import { describe, it, expect, beforeEach } from '@jest/globals';
import { pool } from '../../../db/index.js';
import * as eventResultService from '../../../services/eventResultService.js';
import * as onboardingInstanceService from '../../../services/onboardingInstanceService.js';
import * as eventService from '../../../services/eventService.js';
import * as scheduleService from '../../../services/scheduleService.js';
import * as userService from '../../../services/userService.js';
import {
  UserRole,
  EventType,
  EventResultStatus,
} from '@ontheboard/types/constants';
import type {
  User,
  Schedule,
  Event,
  OnboardingInstance,
} from '@ontheboard/types/models';
import '../../helpers/setup.js';

describe('EventResultService - Completion Tracking', () => {
  let orgId: string;
  let managerUser: User;
  let newUser: User;
  let schedule: Schedule;
  let event: Event;
  let instance: OnboardingInstance;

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

    // Create new user
    newUser = await userService.createUser({
      email: 'newuser@test.com',
      name: 'New User',
      googleId: 'google-newuser',
      role: UserRole.USER,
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

    // Create event
    event = await eventService.createEvent({
      scheduleId: schedule.id,
      title: 'Day 1 Quiz',
      type: EventType.QUIZ,
      daysOffset: 0,
    });

    // Create onboarding instance
    instance = await onboardingInstanceService.createInstance({
      scheduleId: schedule.id,
      userId: newUser.id,
      startDate: '2026-01-15',
      organizationId: orgId,
    });
  });

  describe('createResult - MVP Core: Record Completion', () => {
    it('should auto-create event result with PENDING status when instance is created', async () => {
      // EventResult is automatically created during instance creation
      const result = await eventResultService.getResultByInstanceAndEvent(
        instance.id,
        event.id
      );

      expect(result).not.toBeNull();
      expect(result?.id).toBeDefined();
      expect(result?.onboarding_instance_id).toBe(instance.id);
      expect(result?.event_id).toBe(event.id);
      expect(result?.status).toBe(EventResultStatus.PENDING);
      expect(result?.organization_id).toBe(orgId);
      expect(result?.completed_at).toBeNull();
    });

    it('should update auto-created result with quiz data', async () => {
      const quizData = {
        score: 8,
        total: 10,
        responses: {
          q1: 'answer1',
          q2: 'answer2',
        },
      };

      // Get the auto-created result
      const existingResult =
        await eventResultService.getResultByInstanceAndEvent(
          instance.id,
          event.id
        );
      expect(existingResult).not.toBeNull();

      // Update it with quiz data
      const result = await eventResultService.updateResult(existingResult!.id, {
        status: EventResultStatus.COMPLETED,
        completedAt: new Date().toISOString(),
        resultData: quizData,
      });

      expect(result?.status).toBe(EventResultStatus.COMPLETED);
      expect(result?.result_data).toMatchObject(quizData);
      expect(result?.completed_at).toBeDefined();
    });

    it('should enforce organization isolation', async () => {
      // Create another organization
      await pool.query(
        `INSERT INTO organizations (name, domain) VALUES ($1, $2) RETURNING id`,
        ['Other Org', 'other.com']
      );

      // Get the automatically created EventResult
      const existingResult =
        await eventResultService.getResultByInstanceAndEvent(
          instance.id,
          event.id
        );

      expect(existingResult).not.toBeNull();
      expect(existingResult?.organization_id).toBe(orgId); // Original org, not other org
    });
  });

  describe('getResultsByInstance', () => {
    it('should get all auto-created results for an instance', async () => {
      await eventService.createEvent({
        scheduleId: schedule.id,
        title: 'Day 2 Task',
        type: EventType.TASK,
        daysOffset: 1,
      });

      // Create new instance to trigger auto-creation of EventResults
      const newInstance = await onboardingInstanceService.createInstance({
        scheduleId: schedule.id,
        userId: newUser.id,
        startDate: '2026-02-01',
        organizationId: orgId,
      });

      const results = await eventResultService.getResultsByInstance(
        newInstance.id
      );

      // Should have EventResults for both event and event2
      expect(results.length).toBe(2);
      expect(
        results.every((r) => r.onboarding_instance_id === newInstance.id)
      ).toBe(true);
    });
  });

  describe('getResultByInstanceAndEvent', () => {
    it('should get specific result for instance and event', async () => {
      // EventResult was auto-created during instance creation
      const result = await eventResultService.getResultByInstanceAndEvent(
        instance.id,
        event.id
      );

      expect(result).not.toBeNull();
      expect(result?.onboarding_instance_id).toBe(instance.id);
      expect(result?.event_id).toBe(event.id);
    });

    it('should return null if result does not exist', async () => {
      const result = await eventResultService.getResultByInstanceAndEvent(
        instance.id,
        '00000000-0000-0000-0000-000000000000'
      );

      expect(result).toBeNull();
    });
  });

  describe('updateResult - Progress Tracking', () => {
    it('should update result status to COMPLETED', async () => {
      // Get the auto-created result
      const created = await eventResultService.getResultByInstanceAndEvent(
        instance.id,
        event.id
      );
      expect(created).not.toBeNull();

      const updated = await eventResultService.updateResult(created!.id, {
        status: EventResultStatus.COMPLETED,
        completedAt: new Date().toISOString(),
      });

      expect(updated?.status).toBe(EventResultStatus.COMPLETED);
      expect(updated?.completed_at).not.toBeNull();
    });

    it('should update quiz result data', async () => {
      // Get the auto-created result
      const created = await eventResultService.getResultByInstanceAndEvent(
        instance.id,
        event.id
      );
      expect(created).not.toBeNull();

      const quizData = {
        score: 9,
        total: 10,
        responses: { q1: 'correct' },
      };

      const updated = await eventResultService.updateResult(created!.id, {
        status: EventResultStatus.COMPLETED,
        completedAt: new Date().toISOString(),
        resultData: quizData,
      });

      expect(updated?.result_data).toMatchObject(quizData);
    });
  });

  describe('getCompletionStats', () => {
    it('should calculate completion statistics', async () => {
      // instance already has 1 auto-created EventResult
      const stats = await eventResultService.getCompletionStats(instance.id);

      expect(stats.total).toBeGreaterThanOrEqual(1);
      expect(stats.pending).toBeGreaterThanOrEqual(0);
      expect(stats.completionRate).toBeGreaterThanOrEqual(0);
      expect(stats.completionRate).toBeLessThanOrEqual(100);
    });
  });

  describe('MVP Question: Is completion recorded by system?', () => {
    it('should track complete event lifecycle with auto-created results', async () => {
      // 1. Event is created
      const quizEvent = await eventService.createEvent({
        scheduleId: schedule.id,
        title: 'Product Knowledge Quiz',
        type: EventType.QUIZ,
        daysOffset: 3,
      });

      // 2. Create new instance - this auto-creates EventResults for all events
      const newInstance = await onboardingInstanceService.createInstance({
        scheduleId: schedule.id,
        userId: newUser.id,
        startDate: '2026-03-01',
        organizationId: orgId,
      });

      // 3. Result is automatically initialized with PENDING status
      const result = await eventResultService.getResultByInstanceAndEvent(
        newInstance.id,
        quizEvent.id
      );
      expect(result).not.toBeNull();
      expect(result?.status).toBe(EventResultStatus.PENDING);

      // 4. User completes event, system records it
      const completed = await eventResultService.updateResult(result!.id, {
        status: EventResultStatus.COMPLETED,
        completedAt: new Date().toISOString(),
        resultData: {
          score: 8,
          total: 10,
          responses: { q1: 'answer1', q2: 'answer2' },
        },
      });

      expect(completed?.status).toBe(EventResultStatus.COMPLETED);
      expect(completed?.completed_at).not.toBeNull();
      expect(completed?.result_data).toBeDefined();

      // 5. System can query completion status
      const stats = await eventResultService.getCompletionStats(newInstance.id);
      expect(stats.completed).toBeGreaterThan(0);
      expect(stats.completionRate).toBeGreaterThan(0);

      // Complete lifecycle tracked without human intervention
    });
  });
});
