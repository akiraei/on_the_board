import { Router, Request, Response } from 'express';
import * as eventService from '../../services/eventService';
import * as questionService from '../../services/questionService';
import * as eventResultService from '../../services/eventResultService';
import * as onboardingInstanceService from '../../services/onboardingInstanceService';
import { EventType, EventResultStatus } from '@ontheboard/types/constants';
import type { AuthRequest } from '../../middleware/auth';
import logger from '../../utils/logger.js';

const router = Router();

interface QuizAnswer {
  questionId: string;
  answer: string;
}

interface QuizSubmission {
  instanceId: string;
  answers: QuizAnswer[];
}

interface QuizResult {
  score: number;
  total: number;
  passed: boolean;
  answers: {
    questionId: string;
    question: string;
    userAnswer: string;
    correctAnswer: string;
    isCorrect: boolean;
  }[];
}

/**
 * POST /api/app/quizzes/:eventId/submit
 * Submit quiz answers and get automatic grading
 */
router.post('/:eventId/submit', async (req: Request, res: Response) => {
  try {
    const { eventId } = req.params;
    const { instanceId, answers }: QuizSubmission = req.body;
    const userId = (req as AuthRequest).user!.id;
    const organizationId = (req as AuthRequest).organizationId!;

    // Validate input
    if (!instanceId) {
      return res.status(400).json({ error: 'Instance ID is required' });
    }

    if (!answers || !Array.isArray(answers) || answers.length === 0) {
      return res.status(400).json({ error: 'Answers are required' });
    }

    // Verify event exists and is a QUIZ type
    const event = await eventService.findById(eventId);
    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }

    if (event.type !== EventType.QUIZ) {
      return res.status(400).json({ error: 'Event is not a quiz' });
    }

    // Verify instance exists and belongs to user
    const instance = await onboardingInstanceService.findById(instanceId);
    if (
      !instance ||
      instance.user_id !== userId ||
      instance.organization_id !== organizationId
    ) {
      return res.status(404).json({ error: 'Onboarding instance not found' });
    }

    // Get all question IDs from answers
    const questionIds = answers.map((a) => a.questionId);
    const questions = await questionService.getQuestionsByIds(questionIds);

    if (questions.length !== answers.length) {
      return res.status(400).json({ error: 'Some questions not found' });
    }

    // Verify all questions belong to the same organization
    const invalidQuestions = questions.filter(
      (q) => q.organization_id !== organizationId
    );
    if (invalidQuestions.length > 0) {
      return res.status(403).json({ error: 'Access denied to some questions' });
    }

    // Grade the quiz
    const result = gradeQuiz(questions, answers);

    // Create or update EventResult
    let eventResult = await eventResultService.getResultByInstanceAndEvent(
      instanceId,
      eventId
    );

    const resultData = {
      score: result.score,
      total: result.total,
      passed: result.passed,
      responses: answers.reduce(
        (acc, a) => {
          acc[a.questionId] = a.answer;
          return acc;
        },
        {} as Record<string, string>
      ),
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
      ...result,
    });
  } catch (error) {
    const organizationId = (req as AuthRequest).organizationId!;
    const userId = (req as AuthRequest).user?.id;
    logger.error(
      'Submit quiz error',
      {
        organizationId,
        userId,
        eventId: req.params.eventId,
        path: req.path,
        method: req.method,
      },
      error as Error
    );
    res.status(500).json({ error: 'Failed to submit quiz' });
  }
});

/**
 * GET /api/app/quizzes/:eventId/questions
 * Get quiz questions for an event
 */
router.get('/:eventId/questions', async (req: Request, res: Response) => {
  try {
    const { eventId } = req.params;
    const organizationId = (req as AuthRequest).organizationId!;

    // Verify event exists and is a QUIZ type
    const event = await eventService.findById(eventId);
    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }

    if (event.type !== EventType.QUIZ) {
      return res.status(400).json({ error: 'Event is not a quiz' });
    }

    // Get all questions for this organization
    const result = await questionService.getAllQuestions(organizationId);

    // Return questions without correct answers
    const questionsWithoutAnswers = result.questions.map((q) => ({
      id: q.id,
      question_text: q.question_text,
      question_type: q.question_type,
      choices: q.choices,
      points: q.points,
      order_index: q.order_index,
    }));

    res.json(questionsWithoutAnswers);
  } catch (error) {
    const organizationId = (req as AuthRequest).organizationId!;
    const userId = (req as AuthRequest).user?.id;
    logger.error(
      'Get quiz questions error',
      {
        organizationId,
        userId,
        eventId: req.params.eventId,
        path: req.path,
        method: req.method,
      },
      error as Error
    );
    res.status(500).json({ error: 'Failed to get quiz questions' });
  }
});

/**
 * Grade a quiz submission
 */
function gradeQuiz(questions: any[], answers: QuizAnswer[]): QuizResult {
  const answerMap = new Map(answers.map((a) => [a.questionId, a.answer]));

  let correctCount = 0;
  const gradedAnswers = questions.map((q) => {
    const userAnswer = answerMap.get(q.id) || '';
    const correctAnswer = q.correct_answer;

    // Normalize answers for comparison (trim, lowercase)
    const normalizedUserAnswer = userAnswer.trim().toLowerCase();
    const normalizedCorrectAnswer = correctAnswer.trim().toLowerCase();

    const isCorrect = normalizedUserAnswer === normalizedCorrectAnswer;

    if (isCorrect) {
      correctCount++;
    }

    return {
      questionId: q.id,
      question: q.question_text,
      userAnswer,
      correctAnswer,
      isCorrect,
    };
  });

  const total = questions.length;
  const score = correctCount;
  const passed = total > 0 && score / total >= 0.7; // 70% pass threshold

  return {
    score,
    total,
    passed,
    answers: gradedAnswers,
  };
}

export default router;
