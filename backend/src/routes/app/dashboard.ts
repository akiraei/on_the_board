import { Router, Request, Response } from 'express';
import * as progressService from '../../services/progressService.js';
import { requireRole } from '../../middleware/requireRole.js';
import { UserRole } from '@ontheboard/types/constants';
import type { AuthRequest } from '../../middleware/auth.js';
import logger from '../../utils/logger.js';

const router = Router();

/**
 * GET /api/app/dashboard/stats
 * Get team-wide dashboard statistics
 * Manager only
 */
router.get(
  '/stats',
  requireRole([UserRole.MANAGER]),
  async (req: Request, res: Response) => {
    try {
      const organizationId = (req as AuthRequest).organizationId!;
      const overview = await progressService.getTeamOverview(organizationId);
      res.json(overview);
    } catch (error) {
      const user = (req as AuthRequest).user;
      logger.error(
        'Error getting dashboard stats',
        {
          userId: user?.id,
          organizationId: user?.organization_id ?? undefined,
          path: req.path,
          method: req.method,
        },
        error as Error
      );
      res.status(500).json({ error: 'Failed to get dashboard stats' });
    }
  }
);

/**
 * GET /api/app/dashboard/users/progress
 * Get progress for all users in organization
 * Manager only
 */
router.get(
  '/users/progress',
  requireRole([UserRole.MANAGER]),
  async (req: Request, res: Response) => {
    try {
      const organizationId = (req as AuthRequest).organizationId!;
      const overview = await progressService.getTeamOverview(organizationId);
      res.json(overview);
    } catch (error) {
      const user = (req as AuthRequest).user;
      logger.error(
        'Error getting user progress',
        {
          userId: user?.id,
          organizationId: user?.organization_id ?? undefined,
          path: req.path,
          method: req.method,
        },
        error as Error
      );
      res.status(500).json({ error: 'Failed to get user progress' });
    }
  }
);

/**
 * GET /api/app/dashboard/quiz-stats
 * Get quiz statistics including question-level analysis
 * Manager only
 */
router.get(
  '/quiz-stats',
  requireRole([UserRole.MANAGER]),
  async (req: Request, res: Response) => {
    try {
      const organizationId = (req as AuthRequest).organizationId!;
      const stats = await progressService.getQuizStats(organizationId);
      res.json(stats);
    } catch (error) {
      const user = (req as AuthRequest).user;
      logger.error(
        'Error getting quiz stats',
        {
          userId: user?.id,
          organizationId: user?.organization_id ?? undefined,
          path: req.path,
          method: req.method,
        },
        error as Error
      );
      res.status(500).json({ error: 'Failed to get quiz stats' });
    }
  }
);

/**
 * GET /api/app/dashboard/schedule/:scheduleId
 * Get progress for a specific schedule
 * Manager only
 */
router.get(
  '/schedule/:scheduleId',
  requireRole([UserRole.MANAGER]),
  async (req: Request, res: Response) => {
    try {
      const { scheduleId } = req.params;
      const organizationId = (req as AuthRequest).organizationId!;

      const progress = await progressService.getScheduleProgress(
        scheduleId,
        organizationId
      );

      if (!progress) {
        return res.status(404).json({ error: 'Schedule not found' });
      }

      res.json(progress);
    } catch (error) {
      const user = (req as AuthRequest).user;
      logger.error(
        'Error getting schedule progress',
        {
          userId: user?.id,
          organizationId: user?.organization_id ?? undefined,
          scheduleId: req.params.scheduleId,
          path: req.path,
          method: req.method,
        },
        error as Error
      );
      res.status(500).json({ error: 'Failed to get schedule progress' });
    }
  }
);

/**
 * GET /api/app/dashboard/delayed
 * Get list of users with overdue events
 * Manager only
 */
router.get(
  '/delayed',
  requireRole([UserRole.MANAGER]),
  async (req: Request, res: Response) => {
    try {
      const organizationId = (req as AuthRequest).organizationId!;
      const delayed = await progressService.getDelayedUsers(organizationId);
      res.json(delayed);
    } catch (error) {
      const user = (req as AuthRequest).user;
      logger.error(
        'Error getting delayed users',
        {
          userId: user?.id,
          organizationId: user?.organization_id ?? undefined,
          path: req.path,
          method: req.method,
        },
        error as Error
      );
      res.status(500).json({ error: 'Failed to get delayed users' });
    }
  }
);

/**
 * GET /api/app/dashboard/today
 * Get today's tasks for the current user
 * MVP Core: "What should I do today?"
 */
router.get('/today', async (req: Request, res: Response) => {
  try {
    const currentUser = (req as AuthRequest).user!;
    const organizationId = (req as AuthRequest).organizationId!;

    const todaysTasks = await progressService.getTodaysTasks(
      currentUser.id,
      organizationId
    );

    res.json(todaysTasks);
  } catch (error) {
    const currentUser = (req as AuthRequest).user;
    logger.error(
      "Error getting today's tasks",
      {
        userId: currentUser?.id,
        organizationId: currentUser?.organization_id ?? undefined,
        path: req.path,
        method: req.method,
      },
      error as Error
    );
    res.status(500).json({ error: "Failed to get today's tasks" });
  }
});

/**
 * GET /api/app/dashboard/instance/:instanceId/progress
 * Get progress rate for a specific onboarding instance
 * MVP Core: Progress tracking
 */
router.get(
  '/instance/:instanceId/progress',
  async (req: Request, res: Response) => {
    try {
      const { instanceId } = req.params;
      const currentUser = (req as AuthRequest).user!;
      const organizationId = (req as AuthRequest).organizationId!;

      const progress = await progressService.getInstanceProgress(
        instanceId,
        currentUser.id,
        currentUser.role,
        organizationId
      );

      if (!progress) {
        return res
          .status(404)
          .json({ error: 'Instance not found or access denied' });
      }

      res.json(progress);
    } catch (error) {
      const currentUser = (req as AuthRequest).user;
      logger.error(
        'Error getting instance progress',
        {
          userId: currentUser?.id,
          organizationId: currentUser?.organization_id ?? undefined,
          instanceId: req.params.instanceId,
          path: req.path,
          method: req.method,
        },
        error as Error
      );
      res.status(500).json({ error: 'Failed to get instance progress' });
    }
  }
);

/**
 * GET /api/app/dashboard/user/:userId
 * Get individual user's onboarding progress
 * Users can only view their own progress, managers can view anyone's
 */
router.get('/user/:userId', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const currentUser = (req as AuthRequest).user!;
    const organizationId = (req as AuthRequest).organizationId!;

    // Check authorization: user can only view own progress, manager can view all
    if (currentUser.role !== UserRole.MANAGER && currentUser.id !== userId) {
      return res
        .status(403)
        .json({ error: 'Not authorized to view this user progress' });
    }

    const progress = await progressService.getUserProgress(
      userId,
      organizationId
    );

    if (!progress) {
      return res
        .status(404)
        .json({ error: 'No active onboarding found for user' });
    }

    res.json(progress);
  } catch (error) {
    const currentUser = (req as AuthRequest).user;
    logger.error(
      'Error getting user progress',
      {
        userId: currentUser?.id,
        organizationId: currentUser?.organization_id ?? undefined,
        targetUserId: req.params.userId,
        path: req.path,
        method: req.method,
      },
      error as Error
    );
    res.status(500).json({ error: 'Failed to get user progress' });
  }
});

export default router;
