import { Router, Request, Response } from 'express';
import * as eventService from '../../services/eventService';
import * as eventResultService from '../../services/eventResultService';
import * as onboardingInstanceService from '../../services/onboardingInstanceService';
import { requireRole } from '../../middleware/requireRole';
import {
  UserRole,
  EventType,
  EventResultStatus,
} from '@ontheboard/types/constants';
import type { AuthRequest } from '../../middleware/auth';
import logger from '../../utils/logger.js';

const router = Router();

interface MeetingCompletion {
  instanceId: string;
  notes?: string;
  attended: boolean;
  attendees?: string[];
}

/**
 * POST /api/app/meetings/:eventId/complete
 * Complete a meeting event
 */
router.post('/:eventId/complete', async (req: Request, res: Response) => {
  try {
    const { eventId } = req.params;
    const { instanceId, notes, attended, attendees }: MeetingCompletion =
      req.body;
    const userId = (req as AuthRequest).user!.id;
    const organizationId = (req as AuthRequest).organizationId!;

    // Validate input
    if (!instanceId) {
      return res.status(400).json({ error: 'Instance ID is required' });
    }

    if (attended === undefined) {
      return res.status(400).json({ error: 'Attended status is required' });
    }

    // Verify event exists and is a MEETING type
    const event = await eventService.findById(eventId);
    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }

    if (event.type !== EventType.MEETING) {
      return res.status(400).json({ error: 'Event is not a meeting' });
    }

    // Verify instance exists and belongs to user or user is MANAGER
    const instance = await onboardingInstanceService.findById(instanceId);
    const user = (req as AuthRequest).user!;

    if (!instance || instance.organization_id !== organizationId) {
      return res.status(404).json({ error: 'Onboarding instance not found' });
    }

    // Allow if user owns the instance OR is a MANAGER
    const canComplete =
      instance.user_id === userId || user.role === UserRole.MANAGER;
    if (!canComplete) {
      return res
        .status(403)
        .json({ error: 'Not authorized to complete this meeting' });
    }

    // Create or update EventResult with meeting data
    let eventResult = await eventResultService.getResultByInstanceAndEvent(
      instanceId,
      eventId
    );

    const resultData = {
      attended,
      notes: notes || '',
      attendees: attendees || [],
      completedBy: userId,
    };

    if (eventResult) {
      // Update existing result
      eventResult = await eventResultService.updateResult(eventResult.id, {
        status: EventResultStatus.COMPLETED,
        completedAt: new Date().toISOString(),
        resultData,
      });
    } else {
      // Create new result
      eventResult = await eventResultService.createResult({
        onboardingInstanceId: instanceId,
        eventId,
        status: EventResultStatus.COMPLETED,
        completedAt: new Date().toISOString(),
        resultData,
        organizationId,
      });
    }

    res.json({
      eventResultId: eventResult?.id,
      status: 'completed',
      attended,
      notes: notes || '',
    });
  } catch (error) {
    const organizationId = (req as AuthRequest).organizationId!;
    const userId = (req as AuthRequest).user?.id;
    logger.error(
      'Complete meeting error',
      {
        organizationId,
        userId,
        eventId: req.params.eventId,
        path: req.path,
        method: req.method,
      },
      error as Error
    );
    res.status(500).json({ error: 'Failed to complete meeting' });
  }
});

/**
 * GET /api/app/meetings/:eventId/agenda
 * Get meeting agenda
 */
router.get('/:eventId/agenda', async (req: Request, res: Response) => {
  try {
    const { eventId } = req.params;

    const event = await eventService.findById(eventId);
    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }

    if (event.type !== EventType.MEETING) {
      return res.status(400).json({ error: 'Event is not a meeting' });
    }

    // Extract agenda from metadata
    const metadata = event.metadata as any;
    const agenda = metadata?.agenda || '';
    const attendees = metadata?.attendees || [];

    res.json({
      eventId: event.id,
      title: event.title,
      description: event.description,
      agenda,
      attendees,
      daysOffset: event.days_offset,
      timeOfDay: event.time_of_day,
      durationMinutes: event.duration_minutes,
    });
  } catch (error) {
    const organizationId = (req as AuthRequest).organizationId!;
    const userId = (req as AuthRequest).user?.id;
    logger.error(
      'Get meeting agenda error',
      {
        organizationId,
        userId,
        eventId: req.params.eventId,
        path: req.path,
        method: req.method,
      },
      error as Error
    );
    res.status(500).json({ error: 'Failed to get meeting agenda' });
  }
});

/**
 * PUT /api/app/meetings/:eventId/agenda
 * Update meeting agenda (MANAGER only)
 */
router.put(
  '/:eventId/agenda',
  requireRole([UserRole.MANAGER]),
  async (req: Request, res: Response) => {
    try {
      const { eventId } = req.params;
      const { agenda, attendees } = req.body;

      const event = await eventService.findById(eventId);
      if (!event) {
        return res.status(404).json({ error: 'Event not found' });
      }

      if (event.type !== EventType.MEETING) {
        return res.status(400).json({ error: 'Event is not a meeting' });
      }

      // Update metadata with new agenda
      const currentMetadata = (event.metadata as any) || {};
      const updatedMetadata = {
        ...currentMetadata,
        agenda: agenda || currentMetadata.agenda || '',
        attendees: attendees || currentMetadata.attendees || [],
      };

      const updatedEvent = await eventService.updateEvent(eventId, {
        metadata: updatedMetadata,
      });

      res.json({
        eventId: updatedEvent?.id,
        agenda: updatedMetadata.agenda,
        attendees: updatedMetadata.attendees,
      });
    } catch (error) {
      const organizationId = (req as AuthRequest).organizationId!;
      const userId = (req as AuthRequest).user?.id;
      logger.error(
        'Update meeting agenda error',
        {
          organizationId,
          userId,
          eventId: req.params.eventId,
          path: req.path,
          method: req.method,
        },
        error as Error
      );
      res.status(500).json({ error: 'Failed to update meeting agenda' });
    }
  }
);

export default router;
