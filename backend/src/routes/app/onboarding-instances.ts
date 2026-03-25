import express, { Request, Response } from 'express';
import * as onboardingInstanceService from '../../services/onboardingInstanceService';
import { requireRole } from '../../middleware/requireRole';
import { UserRole } from '@ontheboard/types/constants';
import type { AuthRequest } from '../../middleware/auth';
import logger from '../../utils/logger.js';

const router = express.Router();

// Create onboarding instance (MANAGER only)
router.post(
  '/',
  requireRole([UserRole.MANAGER]),
  async (req: Request, res: Response) => {
    try {
      const { scheduleId, userId, startDate, status } = req.body;
      const organizationId = (req as AuthRequest).organizationId!;

      if (!scheduleId || !userId || !startDate) {
        return res.status(400).json({ error: 'Missing required fields' });
      }

      const instance = await onboardingInstanceService.createInstance({
        scheduleId,
        userId,
        startDate,
        status,
        organizationId,
      });

      res.status(201).json({ instance });
    } catch (error: any) {
      const organizationId = (req as AuthRequest).organizationId!;
      const userId = (req as AuthRequest).user?.id;
      logger.error(
        'Error creating onboarding instance',
        { organizationId, userId, path: req.path, method: req.method },
        error as Error
      );
      if (error.code === '23503') {
        // Foreign key violation
        return res.status(400).json({ error: 'Schedule or user not found' });
      }
      res.status(500).json({ error: 'Failed to create onboarding instance' });
    }
  }
);

// Get onboarding instances
router.get('/', async (req: Request, res: Response) => {
  try {
    const { userId, scheduleId } = req.query;
    const currentUser = (req as AuthRequest).user!;
    const organizationId = (req as AuthRequest).organizationId!;

    let instances;

    // Regular users can only see their own instances
    if (currentUser.role === UserRole.USER) {
      instances = await onboardingInstanceService.getInstancesByUser(
        currentUser.id,
        organizationId
      );
    }
    // Managers can filter by userId or scheduleId within organization
    else if (userId && typeof userId === 'string') {
      instances = await onboardingInstanceService.getInstancesByUser(
        userId,
        organizationId
      );
    } else if (scheduleId && typeof scheduleId === 'string') {
      instances = await onboardingInstanceService.getInstancesBySchedule(
        scheduleId,
        organizationId
      );
    } else {
      instances =
        await onboardingInstanceService.getActiveInstances(organizationId);
    }

    res.json({ instances });
  } catch (error) {
    const organizationId = (req as AuthRequest).organizationId!;
    const userId = (req as AuthRequest).user?.id;
    logger.error(
      'Error fetching onboarding instances',
      { organizationId, userId, path: req.path, method: req.method },
      error as Error
    );
    res.status(500).json({ error: 'Failed to fetch onboarding instances' });
  }
});

// Get onboarding instance by ID
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const currentUser = (req as AuthRequest).user!;
    const organizationId = (req as AuthRequest).organizationId!;

    const instance = await onboardingInstanceService.findById(id);

    if (!instance) {
      return res.status(404).json({ error: 'Onboarding instance not found' });
    }

    // Verify instance belongs to the same organization
    if (instance.organization_id !== organizationId) {
      return res.status(404).json({ error: 'Onboarding instance not found' });
    }

    // Regular users can only access their own instances
    if (
      currentUser.role === UserRole.USER &&
      instance.user_id !== currentUser.id
    ) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }

    res.json({ instance });
  } catch (error) {
    const organizationId = (req as AuthRequest).organizationId!;
    const userId = (req as AuthRequest).user?.id;
    logger.error(
      'Error fetching onboarding instance',
      {
        organizationId,
        userId,
        instanceId: req.params.id,
        path: req.path,
        method: req.method,
      },
      error as Error
    );
    res.status(500).json({ error: 'Failed to fetch onboarding instance' });
  }
});

// Update onboarding instance (MANAGER only)
router.put(
  '/:id',
  requireRole([UserRole.MANAGER]),
  async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { status, progressPercentage, completedAt } = req.body;
      const organizationId = (req as AuthRequest).organizationId!;

      // First check if instance exists and belongs to organization
      const existing = await onboardingInstanceService.findById(id);
      if (!existing || existing.organization_id !== organizationId) {
        return res.status(404).json({ error: 'Onboarding instance not found' });
      }

      const instance = await onboardingInstanceService.updateInstance(id, {
        status,
        progressPercentage,
        completedAt,
      });

      if (!instance) {
        return res.status(404).json({ error: 'Onboarding instance not found' });
      }

      res.json({ instance });
    } catch (error) {
      const organizationId = (req as AuthRequest).organizationId!;
      const userId = (req as AuthRequest).user?.id;
      logger.error(
        'Error updating onboarding instance',
        {
          organizationId,
          userId,
          instanceId: req.params.id,
          path: req.path,
          method: req.method,
        },
        error as Error
      );
      res.status(500).json({ error: 'Failed to update onboarding instance' });
    }
  }
);

// Delete onboarding instance (MANAGER only)
router.delete(
  '/:id',
  requireRole([UserRole.MANAGER]),
  async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const organizationId = (req as AuthRequest).organizationId!;

      // First check if instance exists and belongs to organization
      const existing = await onboardingInstanceService.findById(id);
      if (!existing || existing.organization_id !== organizationId) {
        return res.status(404).json({ error: 'Onboarding instance not found' });
      }

      const success = await onboardingInstanceService.deleteInstance(id);

      if (!success) {
        return res.status(404).json({ error: 'Onboarding instance not found' });
      }

      res.json({ message: 'Onboarding instance deleted successfully' });
    } catch (error) {
      const organizationId = (req as AuthRequest).organizationId!;
      const userId = (req as AuthRequest).user?.id;
      logger.error(
        'Error deleting onboarding instance',
        {
          organizationId,
          userId,
          instanceId: req.params.id,
          path: req.path,
          method: req.method,
        },
        error as Error
      );
      res.status(500).json({ error: 'Failed to delete onboarding instance' });
    }
  }
);

export default router;
