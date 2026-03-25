import { Router, Request, Response } from 'express';
import { pool } from '../../db/index.js';
import type { AuthRequest } from '../../middleware/auth';
import logger from '../../utils/logger.js';

const router = Router();

/**
 * GET /api/app/events/today
 * Get events scheduled for today
 */
router.get('/today', async (req: Request, res: Response) => {
  try {
    const organizationId = (req as AuthRequest).organizationId!;
    const userId = (req as AuthRequest).user?.id;

    const result = await pool.query(
      `SELECT 
        e.*,
        s.name as schedule_name,
        oi.user_id,
        er.status as result_status,
        er.completed_at
      FROM events e
      JOIN schedules s ON e.schedule_id = s.id
      JOIN onboarding_instances oi ON oi.schedule_id = s.id
      LEFT JOIN event_results er ON er.event_id = e.id AND er.onboarding_instance_id = oi.id
      WHERE e.organization_id = $1
      AND oi.organization_id = $1
      AND DATE(
        oi.start_date + (e.days_offset || ' days')::interval
      ) = CURRENT_DATE
      ORDER BY e.days_offset, e.order_index`,
      [organizationId]
    );

    logger.info('Fetched today events', {
      userId,
      organizationId,
      count: result.rows.length,
    });

    res.json({ events: result.rows });
  } catch (error) {
    const organizationId = (req as AuthRequest).organizationId!;
    const userId = (req as AuthRequest).user?.id;
    logger.error(
      'Get today events error',
      {
        userId,
        organizationId: organizationId ?? undefined,
        path: req.path,
        method: req.method,
      },
      error as Error
    );
    res.status(500).json({ error: 'Failed to get today events' });
  }
});

/**
 * POST /api/app/events/complete
 * Mark an event as completed
 */
router.post('/complete', async (req: Request, res: Response) => {
  try {
    const { eventId } = req.body;
    const user = (req as AuthRequest).user!;
    const organizationId = (req as AuthRequest).organizationId!;

    if (!eventId) {
      return res.status(400).json({ error: 'eventId is required' });
    }

    // Verify event exists and belongs to user's organization
    const eventCheck = await pool.query(
      `SELECT e.id, e.organization_id 
       FROM events e
       WHERE e.id = $1 AND e.organization_id = $2`,
      [eventId, organizationId]
    );

    if (eventCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Event not found' });
    }

    // Find the event result for this user
    const resultCheck = await pool.query(
      `SELECT er.id, er.completed_at
       FROM event_results er
       JOIN onboarding_instances oi ON er.onboarding_instance_id = oi.id
       WHERE er.event_id = $1 
       AND oi.user_id = $2
       AND oi.organization_id = $3`,
      [eventId, user.id, organizationId]
    );

    if (resultCheck.rows.length === 0) {
      return res
        .status(404)
        .json({ error: 'Event result not found for this user' });
    }

    if (resultCheck.rows[0].completed_at) {
      return res.status(400).json({ error: 'Event already completed' });
    }

    // Mark as completed
    const result = await pool.query(
      `UPDATE event_results 
       SET 
         status = 'COMPLETED',
         completed_at = NOW(), 
         updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [resultCheck.rows[0].id]
    );

    logger.info('Event completed', {
      userId: user.id,
      organizationId,
      eventId,
      eventResultId: resultCheck.rows[0].id,
    });

    res.json({ result: result.rows[0] });
  } catch (error) {
    const organizationId = (req as AuthRequest).organizationId!;
    const userId = (req as AuthRequest).user?.id;
    logger.error(
      'Complete event error',
      {
        userId,
        organizationId: organizationId ?? undefined,
        path: req.path,
        method: req.method,
      },
      error as Error
    );
    res.status(500).json({ error: 'Failed to complete event' });
  }
});

export default router;
