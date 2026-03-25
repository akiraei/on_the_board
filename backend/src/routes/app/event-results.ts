import express, { Request, Response } from 'express';
import * as eventResultService from '../../services/eventResultService';
import * as onboardingInstanceService from '../../services/onboardingInstanceService';
import { UserRole } from '@ontheboard/types/constants';
import type { AuthRequest } from '../../middleware/auth';
import logger from '../../utils/logger.js';

const router = express.Router();

// Create event result
router.post('/', async (req: Request, res: Response) => {
  try {
    const {
      onboardingInstanceId,
      eventId,
      status,
      completedAt,
      resultData,
      reminderSentAt,
    } = req.body;
    const organizationId = (req as AuthRequest).organizationId!;

    if (!onboardingInstanceId || !eventId) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const result = await eventResultService.createResult({
      onboardingInstanceId,
      eventId,
      status,
      completedAt,
      resultData,
      reminderSentAt,
      organizationId,
    });

    res.status(201).json({ result });
  } catch (error: any) {
    const organizationId = (req as AuthRequest).organizationId!;
    const userId = (req as AuthRequest).user?.id;
    logger.error(
      'Error creating event result',
      { organizationId, userId, path: req.path, method: req.method },
      error as Error
    );
    if (error.code === '23503') {
      return res
        .status(400)
        .json({ error: 'Onboarding instance or event not found' });
    }
    if (error.code === '23505') {
      return res
        .status(400)
        .json({ error: 'Result already exists for this event' });
    }
    res.status(500).json({ error: 'Failed to create event result' });
  }
});

// Get event results by instance
router.get('/', async (req: Request, res: Response) => {
  try {
    const { instanceId } = req.query;
    const currentUser = (req as AuthRequest).user!;
    const organizationId = (req as AuthRequest).organizationId!;

    if (!instanceId || typeof instanceId !== 'string') {
      return res.status(400).json({ error: 'instanceId is required' });
    }

    // Check if user has access to this instance
    const instance = await onboardingInstanceService.findById(instanceId);
    if (!instance) {
      return res.status(404).json({ error: 'Onboarding instance not found' });
    }

    // Verify instance belongs to the same organization
    if (instance.organization_id !== organizationId) {
      return res.status(404).json({ error: 'Onboarding instance not found' });
    }

    // Regular users can only access their own instance results
    if (
      currentUser.role === UserRole.USER &&
      instance.user_id !== currentUser.id
    ) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }

    const results = await eventResultService.getResultsByInstance(instanceId);

    res.json({ results });
  } catch (error) {
    const organizationId = (req as AuthRequest).organizationId!;
    const userId = (req as AuthRequest).user?.id;
    logger.error(
      'Error fetching event results',
      {
        organizationId,
        userId,
        instanceId: req.query.instanceId as string,
        path: req.path,
        method: req.method,
      },
      error as Error
    );
    res.status(500).json({ error: 'Failed to fetch event results' });
  }
});

// Get event result by ID
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const currentUser = (req as AuthRequest).user!;
    const organizationId = (req as AuthRequest).organizationId!;

    const result = await eventResultService.findById(id);

    if (!result) {
      return res.status(404).json({ error: 'Event result not found' });
    }

    // Verify result belongs to the same organization
    if (result.organization_id !== organizationId) {
      return res.status(404).json({ error: 'Event result not found' });
    }

    // Check if user has access to this result
    const instance = await onboardingInstanceService.findById(
      result.onboarding_instance_id
    );

    if (
      currentUser.role === UserRole.USER &&
      instance?.user_id !== currentUser.id
    ) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }

    res.json({ result });
  } catch (error) {
    const organizationId = (req as AuthRequest).organizationId!;
    const userId = (req as AuthRequest).user?.id;
    logger.error(
      'Error fetching event result',
      {
        organizationId,
        userId,
        resultId: req.params.id,
        path: req.path,
        method: req.method,
      },
      error as Error
    );
    res.status(500).json({ error: 'Failed to fetch event result' });
  }
});

// Update event result
router.put('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { status, completedAt, resultData, reminderSentAt } = req.body;
    const currentUser = (req as AuthRequest).user!;
    const organizationId = (req as AuthRequest).organizationId!;

    // Check if result exists and user has access
    const existingResult = await eventResultService.findById(id);
    if (!existingResult) {
      return res.status(404).json({ error: 'Event result not found' });
    }

    // Verify result belongs to the same organization
    if (existingResult.organization_id !== organizationId) {
      return res.status(404).json({ error: 'Event result not found' });
    }

    const instance = await onboardingInstanceService.findById(
      existingResult.onboarding_instance_id
    );

    if (
      currentUser.role === UserRole.USER &&
      instance?.user_id !== currentUser.id
    ) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }

    const result = await eventResultService.updateResult(id, {
      status,
      completedAt,
      resultData,
      reminderSentAt,
    });

    if (!result) {
      return res.status(404).json({ error: 'Event result not found' });
    }

    res.json({ result });
  } catch (error) {
    const organizationId = (req as AuthRequest).organizationId!;
    const userId = (req as AuthRequest).user?.id;
    logger.error(
      'Error updating event result',
      {
        organizationId,
        userId,
        resultId: req.params.id,
        path: req.path,
        method: req.method,
      },
      error as Error
    );
    res.status(500).json({ error: 'Failed to update event result' });
  }
});

export default router;
