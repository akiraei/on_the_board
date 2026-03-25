import { describe, it, expect, beforeEach } from '@jest/globals';
import { pool } from '../../../db/index.js';
import * as questionService from '../../../services/questionService.js';
import * as eventService from '../../../services/eventService.js';
import * as scheduleService from '../../../services/scheduleService.js';
import * as userService from '../../../services/userService.js';
import { UserRole, EventType, QuestionType } from '@ontheboard/types/constants';
import type { User, Schedule } from '@ontheboard/types/models';
import '../../helpers/setup.js';

describe('QuestionService - Question Bank Management', () => {
  let orgId: string;
  let managerUser: User;
  let schedule: Schedule;

  beforeEach(async () => {
    // Create organization
    const orgResult = await pool.query(
      `INSERT INTO organizations (name, domain) VALUES ($1, $2) RETURNING id`,
      ['Test Org', 'test.com']
    );
    orgId = orgResult.rows[0].id;

    // Create manager
    managerUser = await userService.createUser({
      email: 'manager@test.com',
      name: 'Manager',
      googleId: 'google-manager',
      role: UserRole.MANAGER,
      organizationId: orgId,
    });

    // Create schedule
    schedule = await scheduleService.createSchedule({
      name: 'Standard Onboarding',
      description: 'Default onboarding schedule',
      isActive: true,
      organizationId: orgId,
      createdBy: managerUser.id,
    });

    // Create quiz event
    await eventService.createEvent({
      scheduleId: schedule.id,
      title: 'Day 1 Quiz',
      type: EventType.QUIZ,
      daysOffset: 0,
    });
  });

  describe('createQuestion - MVP Core: Question Bank', () => {
    it('should create a multiple choice question', async () => {
      const question = await questionService.createQuestion({
        questionText: 'What is our company mission?',
        questionType: QuestionType.MULTIPLE_CHOICE,
        choices: ['Innovation', 'Growth', 'Customer First', 'Teamwork'],
        correctAnswer: 'Customer First',
        orderIndex: 1,
        organizationId: orgId,
      });

      expect(question.id).toBeDefined();
      expect(question.question_text).toBe('What is our company mission?');
      expect(question.question_type).toBe(QuestionType.MULTIPLE_CHOICE);
      expect(question.choices).toEqual([
        'Innovation',
        'Growth',
        'Customer First',
        'Teamwork',
      ]);
      expect(question.correct_answer).toBe('Customer First');
      expect(question.order_index).toBe(1);
      expect(question.organization_id).toBe(orgId);
    });

    it('should create a true/false question', async () => {
      const question = await questionService.createQuestion({
        questionText: 'We have offices in 5 countries',
        questionType: QuestionType.TRUE_FALSE,
        correctAnswer: 'true',
        orderIndex: 2,
        organizationId: orgId,
      });

      expect(question.question_type).toBe(QuestionType.TRUE_FALSE);
      expect(question.correct_answer).toBe('true');
      expect(question.choices).toBeNull();
    });

    it('should create a short answer question', async () => {
      const question = await questionService.createQuestion({
        questionText: 'What is our core product?',
        questionType: QuestionType.SHORT_ANSWER,
        correctAnswer: 'OnTheBoard platform',
        orderIndex: 3,
        organizationId: orgId,
      });

      expect(question.question_type).toBe(QuestionType.SHORT_ANSWER);
      expect(question.choices).toBeNull();
    });

    it('should enforce organization isolation', async () => {
      const question = await questionService.createQuestion({
        questionText: 'Test Question',
        questionType: QuestionType.MULTIPLE_CHOICE,
        choices: ['A', 'B'],
        correctAnswer: 'A',
        orderIndex: 1,
        organizationId: orgId,
      });

      expect(question.organization_id).toBe(orgId);
    });
  });

  describe('getAllQuestions', () => {
    it('should get all questions for organization in order', async () => {
      await questionService.createQuestion({
        questionText: 'Question 3',
        questionType: QuestionType.MULTIPLE_CHOICE,
        choices: ['A', 'B'],
        correctAnswer: 'A',
        orderIndex: 3,
        organizationId: orgId,
      });

      await questionService.createQuestion({
        questionText: 'Question 1',
        questionType: QuestionType.MULTIPLE_CHOICE,
        choices: ['A', 'B'],
        correctAnswer: 'A',
        orderIndex: 1,
        organizationId: orgId,
      });

      await questionService.createQuestion({
        questionText: 'Question 2',
        questionType: QuestionType.TRUE_FALSE,
        correctAnswer: 'true',
        orderIndex: 2,
        organizationId: orgId,
      });

      const result = await questionService.getAllQuestions(orgId);

      expect(result.questions.length).toBe(3);
      expect(result.questions[0].order_index).toBe(1);
      expect(result.questions[1].order_index).toBe(2);
      expect(result.questions[2].order_index).toBe(3);
      expect(result.questions[0].question_text).toBe('Question 1');
    });

    it('should return empty array if no questions exist', async () => {
      const result = await questionService.getAllQuestions(orgId);
      expect(result.questions.length).toBe(0);
    });
  });

  describe('getQuestionsByType', () => {
    it('should filter questions by type', async () => {
      await questionService.createQuestion({
        questionText: 'MC Question',
        questionType: QuestionType.MULTIPLE_CHOICE,
        choices: ['A', 'B'],
        correctAnswer: 'A',
        orderIndex: 1,
        organizationId: orgId,
      });

      await questionService.createQuestion({
        questionText: 'TF Question',
        questionType: QuestionType.TRUE_FALSE,
        correctAnswer: 'true',
        orderIndex: 2,
        organizationId: orgId,
      });

      const mcQuestions = await questionService.getQuestionsByType(
        QuestionType.MULTIPLE_CHOICE
      );

      expect(mcQuestions.length).toBeGreaterThanOrEqual(1);
      expect(
        mcQuestions.some(
          (q) => q.question_type === QuestionType.MULTIPLE_CHOICE
        )
      ).toBe(true);
    });
  });

  describe('updateQuestion', () => {
    it('should update question text', async () => {
      const question = await questionService.createQuestion({
        questionText: 'Original Question',
        questionType: QuestionType.MULTIPLE_CHOICE,
        choices: ['A', 'B'],
        correctAnswer: 'A',
        orderIndex: 1,
        organizationId: orgId,
      });

      const updated = await questionService.updateQuestion(question.id, {
        questionText: 'Updated Question',
      });

      expect(updated?.question_text).toBe('Updated Question');
      expect(updated?.question_type).toBe(QuestionType.MULTIPLE_CHOICE); // Unchanged
    });

    it('should update choices and correct answer', async () => {
      const question = await questionService.createQuestion({
        questionText: 'Test Question',
        questionType: QuestionType.MULTIPLE_CHOICE,
        choices: ['A', 'B'],
        correctAnswer: 'A',
        orderIndex: 1,
        organizationId: orgId,
      });

      const updated = await questionService.updateQuestion(question.id, {
        choices: ['Option 1', 'Option 2', 'Option 3'],
        correctAnswer: 'Option 2',
      });

      expect(updated?.choices).toEqual(['Option 1', 'Option 2', 'Option 3']);
      expect(updated?.correct_answer).toBe('Option 2');
    });

    it('should return null if question does not exist', async () => {
      const updated = await questionService.updateQuestion(
        '00000000-0000-0000-0000-000000000000',
        { questionText: 'New Text' }
      );

      expect(updated).toBeNull();
    });
  });

  describe('deleteQuestion', () => {
    it('should soft delete a question', async () => {
      const question = await questionService.createQuestion({
        questionText: 'To Be Deleted',
        questionType: QuestionType.MULTIPLE_CHOICE,
        choices: ['A', 'B'],
        correctAnswer: 'A',
        orderIndex: 1,
        organizationId: orgId,
      });

      const deleted = await questionService.deleteQuestion(question.id);

      expect(deleted).toBe(true);

      // Verify question is soft deleted
      const found = await questionService.findById(question.id);
      expect(found).toBeNull(); // Should not be returned (soft deleted)
    });

    it('should return false if question does not exist', async () => {
      const deleted = await questionService.deleteQuestion(
        '00000000-0000-0000-0000-000000000000'
      );

      expect(deleted).toBe(false);
    });
  });

  describe('getAllQuestions - Organization Filtering', () => {
    it('should get all questions for organization', async () => {
      await questionService.createQuestion({
        questionText: 'Question 1',
        questionType: QuestionType.MULTIPLE_CHOICE,
        choices: ['A', 'B'],
        correctAnswer: 'A',
        orderIndex: 1,
        organizationId: orgId,
      });

      await questionService.createQuestion({
        questionText: 'Question 2',
        questionType: QuestionType.TRUE_FALSE,
        correctAnswer: 'true',
        orderIndex: 2,
        organizationId: orgId,
      });

      const result = await questionService.getAllQuestions(orgId);

      expect(result.questions.length).toBe(2);
      expect(result.questions.every((q) => q.organization_id === orgId)).toBe(
        true
      );
    });

    it('should enforce organization isolation', async () => {
      // Create another organization
      const orgResult = await pool.query(
        `INSERT INTO organizations (name, domain) VALUES ($1, $2) RETURNING id`,
        ['Other Org', 'other.com']
      );
      const otherOrgId = orgResult.rows[0].id;

      // Create question in first org
      await questionService.createQuestion({
        questionText: 'Org 1 Question',
        questionType: QuestionType.MULTIPLE_CHOICE,
        choices: ['A', 'B'],
        correctAnswer: 'A',
        orderIndex: 1,
        organizationId: orgId,
      });

      // Query from first org should only see its questions
      const result = await questionService.getAllQuestions(orgId, 0, 100);
      expect(result.questions.length).toBe(1); // Only the newly created question
      expect(result.questions.every((q) => q.organization_id === orgId)).toBe(
        true
      );

      // Query from second org should see no questions
      const otherResult = await questionService.getAllQuestions(otherOrgId);
      expect(otherResult.questions.length).toBe(0);
    });
  });

  describe('MVP Question: Is question bank manageable?', () => {
    it('should support complete question lifecycle', async () => {
      // 1. Manager creates quiz questions
      const q1 = await questionService.createQuestion({
        questionText: 'What are our core values?',
        questionType: QuestionType.MULTIPLE_CHOICE,
        choices: ['Innovation', 'Quality', 'Speed', 'Customer First'],
        correctAnswer: 'Customer First',
        orderIndex: 1,
        organizationId: orgId,
      });

      const q2 = await questionService.createQuestion({
        questionText: 'We prioritize innovation over stability',
        questionType: QuestionType.TRUE_FALSE,
        correctAnswer: 'false',
        orderIndex: 2,
        organizationId: orgId,
      });

      // 2. Questions are retrieved in order
      const result = await questionService.getAllQuestions(orgId, 0, 100);
      expect(result.questions.length).toBe(2);
      expect(result.questions[0].order_index).toBe(1);

      // 3. Manager updates question
      await questionService.updateQuestion(q1.id, {
        questionText: 'What is our #1 core value?',
        choices: ['Innovation', 'Quality', 'Customer First'],
        correctAnswer: 'Customer First',
      });

      // 4. Manager removes outdated question
      await questionService.deleteQuestion(q2.id);

      // 5. Final question bank is accurate
      const finalResult = await questionService.getAllQuestions(orgId);
      expect(finalResult.questions.length).toBe(1);
      expect(finalResult.questions[0].question_text).toBe(
        'What is our #1 core value?'
      );

      // Complete CRUD lifecycle managed
    });
  });
});
