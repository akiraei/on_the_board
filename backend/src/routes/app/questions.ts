import express, { Request, Response } from 'express';
import * as questionService from '../../services/questionService';
import { requireRole } from '../../middleware/requireRole';
import { UserRole } from '@ontheboard/types/constants';
import type { AuthRequest } from '../../middleware/auth';
import logger from '../../utils/logger.js';
import { validate } from '../../middleware/validate.js';
import {
  createQuestionSchema,
  updateQuestionSchema,
} from '../../schemas/question.js';

const router = express.Router();

// Create question (MANAGER only)
router.post(
  '/',
  requireRole([UserRole.MANAGER]),
  validate(createQuestionSchema),
  async (req: Request, res: Response) => {
    try {
      const { type, title, options, correct_answer } = req.body;
      const organizationId = (req as AuthRequest).organizationId!;

      const question = await questionService.createQuestion({
        questionText: title,
        questionType: type,
        choices: options,
        correctAnswer: correct_answer,
        points: 1,
        orderIndex: 0,
        organizationId,
      });

      res.status(201).json({ question });
    } catch (error: any) {
      const organizationId = (req as AuthRequest).organizationId!;
      const userId = (req as AuthRequest).user?.id;
      logger.error(
        'Error creating question',
        { organizationId, userId, path: req.path, method: req.method },
        error as Error
      );
      res.status(500).json({ error: 'Failed to create question' });
    }
  }
);

// Get all questions (all authenticated users in organization)
router.get('/', async (req: Request, res: Response) => {
  try {
    const organizationId = (req as AuthRequest).organizationId!;
    const limit = req.query.limit
      ? parseInt(req.query.limit as string, 10)
      : 100;
    const offset = req.query.offset
      ? parseInt(req.query.offset as string, 10)
      : 0;

    const data = await questionService.getAllQuestions(
      organizationId,
      offset,
      limit
    );

    res.json(data);
  } catch (error) {
    const organizationId = (req as AuthRequest).organizationId!;
    const userId = (req as AuthRequest).user?.id;
    logger.error(
      'Error fetching questions',
      { organizationId, userId, path: req.path, method: req.method },
      error as Error
    );
    res.status(500).json({ error: 'Failed to fetch questions' });
  }
});

// Get question by ID (all authenticated users)
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const organizationId = (req as AuthRequest).organizationId!;

    const question = await questionService.findById(id);

    if (!question) {
      return res.status(404).json({ error: 'Question not found' });
    }

    // Verify question belongs to the same organization
    if (question.organization_id !== organizationId) {
      return res.status(404).json({ error: 'Question not found' });
    }

    res.json({ question });
  } catch (error) {
    const organizationId = (req as AuthRequest).organizationId!;
    const userId = (req as AuthRequest).user?.id;
    logger.error(
      'Error fetching question',
      {
        organizationId,
        userId,
        questionId: req.params.id,
        path: req.path,
        method: req.method,
      },
      error as Error
    );
    res.status(500).json({ error: 'Failed to fetch question' });
  }
});

// Update question (MANAGER only)
router.put(
  '/:id',
  requireRole([UserRole.MANAGER]),
  validate(updateQuestionSchema),
  async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { title, options, correct_answer } = req.body;
      const organizationId = (req as AuthRequest).organizationId!;

      // First check if question exists and belongs to organization
      const existing = await questionService.findById(id);
      if (!existing || existing.organization_id !== organizationId) {
        return res.status(404).json({ error: 'Question not found' });
      }

      const question = await questionService.updateQuestion(id, {
        questionText: title,
        choices: options,
        correctAnswer: correct_answer,
      });

      if (!question) {
        return res.status(404).json({ error: 'Question not found' });
      }

      res.json({ question });
    } catch (error) {
      const organizationId = (req as AuthRequest).organizationId!;
      const userId = (req as AuthRequest).user?.id;
      logger.error(
        'Error updating question',
        {
          organizationId,
          userId,
          questionId: req.params.id,
          path: req.path,
          method: req.method,
        },
        error as Error
      );
      res.status(500).json({ error: 'Failed to update question' });
    }
  }
);

// Delete question (MANAGER only)
router.delete(
  '/:id',
  requireRole([UserRole.MANAGER]),
  async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const organizationId = (req as AuthRequest).organizationId!;

      // First check if question exists and belongs to organization
      const existing = await questionService.findById(id);
      if (!existing || existing.organization_id !== organizationId) {
        return res.status(404).json({ error: 'Question not found' });
      }

      const success = await questionService.deleteQuestion(id);

      if (!success) {
        return res.status(404).json({ error: 'Question not found' });
      }

      res.json({ message: 'Question deleted successfully' });
    } catch (error) {
      const organizationId = (req as AuthRequest).organizationId!;
      const userId = (req as AuthRequest).user?.id;
      logger.error(
        'Error deleting question',
        {
          organizationId,
          userId,
          questionId: req.params.id,
          path: req.path,
          method: req.method,
        },
        error as Error
      );
      res.status(500).json({ error: 'Failed to delete question' });
    }
  }
);

export default router;
