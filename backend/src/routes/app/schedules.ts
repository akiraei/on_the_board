import { Router, Request, Response } from 'express';
import * as scheduleService from '../../services/scheduleService';
import * as eventService from '../../services/eventService';
import { requireRole } from '../../middleware/requireRole';
import { UserRole, EventType } from '@ontheboard/types/constants';
import type { AuthRequest } from '../../middleware/auth';
import logger from '../../utils/logger.js';
import { validate } from '../../middleware/validate.js';
import {
  createScheduleSchema,
  updateScheduleSchema,
} from '../../schemas/schedule.js';

const router = Router();

/**
 * POST /api/app/schedules
 * Create new schedule (MANAGER only)
 */
router.post(
  '/',
  requireRole([UserRole.MANAGER]),
  validate(createScheduleSchema),
  async (req: Request, res: Response) => {
    try {
      const { name, description, is_active } = req.body;
      const user = (req as AuthRequest).user!;
      const organizationId = (req as AuthRequest).organizationId!;

      const schedule = await scheduleService.createSchedule({
        name,
        description,
        isActive: is_active,
        organizationId,
        createdBy: user.id,
      });

      res.status(201).json(schedule);
    } catch (error) {
      const organizationId = (req as AuthRequest).organizationId!;
      const userId = (req as AuthRequest).user?.id;
      logger.error(
        'Create schedule error',
        { organizationId, userId, path: req.path, method: req.method },
        error as Error
      );
      res.status(500).json({ error: 'Failed to create schedule' });
    }
  }
);

/**
 * GET /api/app/schedules
 * Get all schedules in the organization
 */
router.get('/', async (req: Request, res: Response) => {
  try {
    const organizationId = (req as AuthRequest).organizationId!;
    const includeInactive = req.query.includeInactive === 'true';
    const limit = req.query.limit
      ? parseInt(req.query.limit as string)
      : undefined;
    const offset = req.query.offset
      ? parseInt(req.query.offset as string)
      : undefined;

    const schedules = await scheduleService.getAllSchedules({
      organizationId,
      includeInactive,
      limit,
      offset,
    });

    res.json(schedules);
  } catch (error) {
    const organizationId = (req as AuthRequest).organizationId!;
    const userId = (req as AuthRequest).user?.id;
    logger.error(
      'Get schedules error',
      { organizationId, userId, path: req.path, method: req.method },
      error as Error
    );
    res.status(500).json({ error: 'Failed to get schedules' });
  }
});

/**
 * GET /api/app/schedules/:id
 * Get schedule by ID
 */
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const organizationId = (req as AuthRequest).organizationId!;

    const schedule = await scheduleService.findById(id);

    if (!schedule) {
      return res.status(404).json({ error: 'Schedule not found' });
    }

    // Verify schedule belongs to the same organization
    if (schedule.organization_id !== organizationId) {
      return res.status(404).json({ error: 'Schedule not found' });
    }

    res.json(schedule);
  } catch (error) {
    const organizationId = (req as AuthRequest).organizationId!;
    const userId = (req as AuthRequest).user?.id;
    logger.error(
      'Get schedule error',
      {
        organizationId,
        userId,
        scheduleId: req.params.id,
        path: req.path,
        method: req.method,
      },
      error as Error
    );
    res.status(500).json({ error: 'Failed to get schedule' });
  }
});

/**
 * PUT /api/app/schedules/:id
 * Update schedule (MANAGER only)
 */
router.put(
  '/:id',
  requireRole([UserRole.MANAGER]),
  validate(updateScheduleSchema),
  async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { name, description, is_active } = req.body;
      const organizationId = (req as AuthRequest).organizationId!;

      const existing = await scheduleService.findById(id);
      if (!existing || existing.organization_id !== organizationId) {
        return res.status(404).json({ error: 'Schedule not found' });
      }

      const schedule = await scheduleService.updateSchedule(id, {
        name,
        description,
        isActive: is_active,
      });

      if (!schedule) {
        return res.status(404).json({ error: 'Schedule not found' });
      }

      res.json(schedule);
    } catch (error) {
      const organizationId = (req as AuthRequest).organizationId!;
      const userId = (req as AuthRequest).user?.id;
      logger.error(
        'Update schedule error',
        {
          organizationId,
          userId,
          scheduleId: req.params.id,
          path: req.path,
          method: req.method,
        },
        error as Error
      );
      res.status(500).json({ error: 'Failed to update schedule' });
    }
  }
);

/**
 * DELETE /api/app/schedules/:id
 * Delete schedule (MANAGER only)
 */
router.delete(
  '/:id',
  requireRole([UserRole.MANAGER]),
  async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const organizationId = (req as AuthRequest).organizationId!;

      // First check if schedule exists and belongs to organization
      const existing = await scheduleService.findById(id);
      if (!existing || existing.organization_id !== organizationId) {
        return res.status(404).json({ error: 'Schedule not found' });
      }

      const deleted = await scheduleService.deleteSchedule(id);

      if (!deleted) {
        return res.status(404).json({ error: 'Schedule not found' });
      }

      res.status(204).send();
    } catch (error) {
      const organizationId = (req as AuthRequest).organizationId!;
      const userId = (req as AuthRequest).user?.id;
      logger.error(
        'Delete schedule error',
        {
          organizationId,
          userId,
          scheduleId: req.params.id,
          path: req.path,
          method: req.method,
        },
        error as Error
      );
      res.status(500).json({ error: 'Failed to delete schedule' });
    }
  }
);
/**
 * POST /api/app/schedules/:scheduleId/events
 * Add event to schedule (MANAGER only)
 */
router.post(
  '/:scheduleId/events',
  requireRole([UserRole.MANAGER]),
  async (req: Request, res: Response) => {
    try {
      const { scheduleId } = req.params;
      const {
        title,
        description,
        type,
        daysOffset,
        timeOfDay,
        reminderHoursBefore,
      } = req.body;
      const organizationId = (req as AuthRequest).organizationId!;

      // Verify schedule exists and belongs to organization
      const schedule = await scheduleService.findById(scheduleId);
      if (!schedule || schedule.organization_id !== organizationId) {
        return res.status(404).json({ error: 'Schedule not found' });
      }

      // Validate required fields
      if (!title || typeof title !== 'string' || title.trim() === '') {
        return res.status(400).json({ error: 'Event title is required' });
      }

      if (!type || !Object.values(EventType).includes(type)) {
        return res.status(400).json({ error: 'Invalid event type' });
      }

      if (daysOffset === undefined || typeof daysOffset !== 'number') {
        return res.status(400).json({ error: 'Days offset is required' });
      }

      const event = await eventService.createEvent({
        scheduleId,
        title,
        description,
        type,
        daysOffset,
        timeOfDay,
        reminderHoursBefore,
      });

      res.status(201).json(event);
    } catch (error) {
      const organizationId = (req as AuthRequest).organizationId!;
      const userId = (req as AuthRequest).user?.id;
      logger.error(
        'Create event error',
        {
          organizationId,
          userId,
          scheduleId: req.params.scheduleId,
          path: req.path,
          method: req.method,
        },
        error as Error
      );
      res.status(500).json({ error: 'Failed to create event' });
    }
  }
);

/**
 * GET /api/app/schedules/:scheduleId/events
 * Get all events for a schedule
 */
router.get('/:scheduleId/events', async (req: Request, res: Response) => {
  try {
    const { scheduleId } = req.params;
    const organizationId = (req as AuthRequest).organizationId!;

    // Verify schedule exists and belongs to organization
    const schedule = await scheduleService.findById(scheduleId);
    if (!schedule || schedule.organization_id !== organizationId) {
      return res.status(404).json({ error: 'Schedule not found' });
    }

    const events = await eventService.getEventsBySchedule(scheduleId);

    res.json(events);
  } catch (error) {
    const organizationId = (req as AuthRequest).organizationId!;
    const userId = (req as AuthRequest).user?.id;
    logger.error(
      'Get schedule events error',
      {
        organizationId,
        userId,
        scheduleId: req.params.scheduleId,
        path: req.path,
        method: req.method,
      },
      error as Error
    );
    res.status(500).json({ error: 'Failed to get events' });
  }
});

/**
 * GET /api/app/schedules/:scheduleId/events/:eventId
 * Get specific event
 */
router.get(
  '/:scheduleId/events/:eventId',
  async (req: Request, res: Response) => {
    try {
      const { scheduleId, eventId } = req.params;
      const organizationId = (req as AuthRequest).organizationId!;

      // Verify schedule exists and belongs to organization
      const schedule = await scheduleService.findById(scheduleId);
      if (!schedule || schedule.organization_id !== organizationId) {
        return res.status(404).json({ error: 'Schedule not found' });
      }

      const event = await eventService.findById(eventId);
      if (!event || event.schedule_id !== scheduleId) {
        return res.status(404).json({ error: 'Event not found' });
      }

      res.json(event);
    } catch (error) {
      const organizationId = (req as AuthRequest).organizationId!;
      const userId = (req as AuthRequest).user?.id;
      logger.error(
        'Get event error',
        {
          organizationId,
          userId,
          scheduleId: req.params.scheduleId,
          eventId: req.params.eventId,
          path: req.path,
          method: req.method,
        },
        error as Error
      );
      res.status(500).json({ error: 'Failed to get event' });
    }
  }
);

/**
 * PUT /api/app/schedules/:scheduleId/events/:eventId
 * Update event (MANAGER only)
 */
router.put(
  '/:scheduleId/events/:eventId',
  requireRole([UserRole.MANAGER]),
  async (req: Request, res: Response) => {
    try {
      const { scheduleId, eventId } = req.params;
      const {
        title,
        description,
        type,
        daysOffset,
        timeOfDay,
        reminderHoursBefore,
      } = req.body;
      const organizationId = (req as AuthRequest).organizationId!;

      // Verify schedule exists and belongs to organization
      const schedule = await scheduleService.findById(scheduleId);
      if (!schedule || schedule.organization_id !== organizationId) {
        return res.status(404).json({ error: 'Schedule not found' });
      }

      // Verify event exists and belongs to schedule
      const existing = await eventService.findById(eventId);
      if (!existing || existing.schedule_id !== scheduleId) {
        return res.status(404).json({ error: 'Event not found' });
      }

      // Validate type if provided
      if (type !== undefined && !Object.values(EventType).includes(type)) {
        return res.status(400).json({ error: 'Invalid event type' });
      }

      const event = await eventService.updateEvent(eventId, {
        title,
        description,
        type,
        daysOffset,
        timeOfDay,
        reminderHoursBefore,
      });

      if (!event) {
        return res.status(404).json({ error: 'Event not found' });
      }

      res.json(event);
    } catch (error) {
      const organizationId = (req as AuthRequest).organizationId!;
      const userId = (req as AuthRequest).user?.id;
      logger.error(
        'Update event error',
        {
          organizationId,
          userId,
          scheduleId: req.params.scheduleId,
          eventId: req.params.eventId,
          path: req.path,
          method: req.method,
        },
        error as Error
      );
      res.status(500).json({ error: 'Failed to update event' });
    }
  }
);

/**
 * DELETE /api/app/schedules/:scheduleId/events/:eventId
 * Delete event (MANAGER only)
 */
router.delete(
  '/:scheduleId/events/:eventId',
  requireRole([UserRole.MANAGER]),
  async (req: Request, res: Response) => {
    try {
      const { scheduleId, eventId } = req.params;
      const organizationId = (req as AuthRequest).organizationId!;

      // Verify schedule exists and belongs to organization
      const schedule = await scheduleService.findById(scheduleId);
      if (!schedule || schedule.organization_id !== organizationId) {
        return res.status(404).json({ error: 'Schedule not found' });
      }

      // Verify event exists and belongs to schedule
      const existing = await eventService.findById(eventId);
      if (!existing || existing.schedule_id !== scheduleId) {
        return res.status(404).json({ error: 'Event not found' });
      }

      const deleted = await eventService.deleteEvent(eventId);

      if (!deleted) {
        return res.status(404).json({ error: 'Event not found' });
      }

      res.status(204).send();
    } catch (error) {
      const organizationId = (req as AuthRequest).organizationId!;
      const userId = (req as AuthRequest).user?.id;
      logger.error(
        'Delete event error',
        {
          organizationId,
          userId,
          scheduleId: req.params.scheduleId,
          eventId: req.params.eventId,
          path: req.path,
          method: req.method,
        },
        error as Error
      );
      res.status(500).json({ error: 'Failed to delete event' });
    }
  }
);

export default router;
