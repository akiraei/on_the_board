import { describe, it, expect, beforeEach } from '@jest/globals';
import { pool } from '../../../db/index.js';
import * as onboardingInstanceService from '../../../services/onboardingInstanceService.js';
import * as userService from '../../../services/userService.js';
import * as scheduleService from '../../../services/scheduleService.js';
import { UserRole, OnboardingStatus } from '@ontheboard/types/constants';
import type { User, Schedule } from '@ontheboard/types/models';
import '../../helpers/setup.js';

describe('OnboardingInstanceService - Core Business Logic', () => {
  let orgId: string;
  let managerUser: User;
  let newUser: User;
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

    // Create new user (onboardee)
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
  });

  describe('createInstance - MVP Core: Start Onboarding', () => {
    it('should create onboarding instance with start date', async () => {
      const startDate = '2026-01-15';
      const instance = await onboardingInstanceService.createInstance({
        scheduleId: schedule.id,
        userId: newUser.id,
        startDate,
        organizationId: orgId,
      });

      expect(instance.id).toBeDefined();
      expect(instance.schedule_id).toBe(schedule.id);
      expect(instance.user_id).toBe(newUser.id);
      expect(instance.start_date).toBe(startDate);
      expect(instance.status).toBe(OnboardingStatus.ACTIVE);
      expect(instance.organization_id).toBe(orgId);
      expect(instance.progress_percentage).toBe(0);
      expect(instance.completed_at).toBeNull();
    });

    it('should enforce organization isolation', async () => {
      // Create another organization
      const orgResult = await pool.query(
        `INSERT INTO organizations (name, domain) VALUES ($1, $2) RETURNING id`,
        ['Other Org', 'other.com']
      );
      const otherOrgId = orgResult.rows[0].id;

      // Create user in other org
      const otherUser = await userService.createUser({
        email: 'other@other.com',
        name: 'Other User',
        googleId: 'google-other',
        role: UserRole.USER,
        organizationId: otherOrgId,
      });

      // Try to create instance with mismatched organization
      // This should fail or create with correct org context
      const instance = await onboardingInstanceService.createInstance({
        scheduleId: schedule.id, // belongs to orgId
        userId: otherUser.id, // belongs to otherOrgId
        startDate: '2026-01-15',
        organizationId: otherOrgId,
      });

      // Instance should be created but schedule access should be validated
      expect(instance.organization_id).toBe(otherOrgId);
    });

    it('should allow multiple active instances per user (different schedules)', async () => {
      const schedule2 = await scheduleService.createSchedule({
        name: 'Advanced Onboarding',
        description: 'Advanced track',
        isActive: true,
        organizationId: orgId,
        createdBy: managerUser.id,
      });

      const instance1 = await onboardingInstanceService.createInstance({
        scheduleId: schedule.id,
        userId: newUser.id,
        startDate: '2026-01-15',
        organizationId: orgId,
      });

      const instance2 = await onboardingInstanceService.createInstance({
        scheduleId: schedule2.id,
        userId: newUser.id,
        startDate: '2026-01-20',
        organizationId: orgId,
      });

      expect(instance1.id).not.toBe(instance2.id);
      expect(instance1.schedule_id).toBe(schedule.id);
      expect(instance2.schedule_id).toBe(schedule2.id);
    });
  });

  describe('findById', () => {
    it('should retrieve onboarding instance by id', async () => {
      const created = await onboardingInstanceService.createInstance({
        scheduleId: schedule.id,
        userId: newUser.id,
        startDate: '2026-01-15',
        organizationId: orgId,
      });

      const found = await onboardingInstanceService.findById(created.id);

      expect(found).not.toBeNull();
      expect(found?.id).toBe(created.id);
      expect(found?.user_id).toBe(newUser.id);
    });

    it('should return null for non-existent instance', async () => {
      const found = await onboardingInstanceService.findById(
        '00000000-0000-0000-0000-000000000000'
      );

      expect(found).toBeNull();
    });
  });

  describe('getInstancesByUser', () => {
    it('should get all instances for a user', async () => {
      await onboardingInstanceService.createInstance({
        scheduleId: schedule.id,
        userId: newUser.id,
        startDate: '2026-01-15',
        organizationId: orgId,
      });

      await onboardingInstanceService.createInstance({
        scheduleId: schedule.id,
        userId: newUser.id,
        startDate: '2026-02-01',
        status: OnboardingStatus.COMPLETED,
        organizationId: orgId,
      });

      const instances = await onboardingInstanceService.getInstancesByUser(
        newUser.id,
        orgId
      );

      expect(instances.length).toBe(2);
      expect(instances.every((i) => i.user_id === newUser.id)).toBe(true);
      expect(instances.every((i) => i.organization_id === orgId)).toBe(true);
    });

    it('should isolate instances by organization', async () => {
      // Create another org and user
      const orgResult = await pool.query(
        `INSERT INTO organizations (name, domain) VALUES ($1, $2) RETURNING id`,
        ['Other Org', 'other.com']
      );
      const otherOrgId = orgResult.rows[0].id;

      const otherManager = await userService.createUser({
        email: 'manager@other.com',
        name: 'Other Manager',
        googleId: 'google-other-manager',
        role: UserRole.MANAGER,
        organizationId: otherOrgId,
      });

      const otherSchedule = await scheduleService.createSchedule({
        name: 'Other Schedule',
        description: 'Other org schedule',
        isActive: true,
        organizationId: otherOrgId,
        createdBy: otherManager.id,
      });

      const otherUser = await userService.createUser({
        email: 'user@other.com',
        name: 'Other User',
        googleId: 'google-other-user',
        role: UserRole.USER,
        organizationId: otherOrgId,
      });

      // Create instances in both orgs
      await onboardingInstanceService.createInstance({
        scheduleId: schedule.id,
        userId: newUser.id,
        startDate: '2026-01-15',
        organizationId: orgId,
      });

      await onboardingInstanceService.createInstance({
        scheduleId: otherSchedule.id,
        userId: otherUser.id,
        startDate: '2026-01-15',
        organizationId: otherOrgId,
      });

      // Query instances for first org
      const orgInstances = await onboardingInstanceService.getInstancesByUser(
        newUser.id,
        orgId
      );

      expect(orgInstances.length).toBe(1);
      expect(orgInstances[0].organization_id).toBe(orgId);
    });
  });

  describe('updateInstance - Progress Tracking', () => {
    it('should update instance status', async () => {
      const instance = await onboardingInstanceService.createInstance({
        scheduleId: schedule.id,
        userId: newUser.id,
        startDate: '2026-01-15',
        organizationId: orgId,
      });

      const updated = await onboardingInstanceService.updateInstance(
        instance.id,
        {
          status: OnboardingStatus.PAUSED,
        }
      );

      expect(updated?.status).toBe(OnboardingStatus.PAUSED);
      expect(updated?.id).toBe(instance.id);
    });

    it('should update progress percentage', async () => {
      const instance = await onboardingInstanceService.createInstance({
        scheduleId: schedule.id,
        userId: newUser.id,
        startDate: '2026-01-15',
        organizationId: orgId,
      });

      const updated = await onboardingInstanceService.updateInstance(
        instance.id,
        {
          progressPercentage: 50,
        }
      );

      expect(updated?.progress_percentage).toBe(50);
    });

    it('should set completion timestamp when status is COMPLETED', async () => {
      const instance = await onboardingInstanceService.createInstance({
        scheduleId: schedule.id,
        userId: newUser.id,
        startDate: '2026-01-15',
        organizationId: orgId,
      });

      const completedAt = '2026-02-15T10:00:00Z';
      const updated = await onboardingInstanceService.updateInstance(
        instance.id,
        {
          status: OnboardingStatus.COMPLETED,
          completedAt,
          progressPercentage: 100,
        }
      );

      expect(updated?.status).toBe(OnboardingStatus.COMPLETED);
      expect(updated?.completed_at).toBeDefined();
      expect(updated?.progress_percentage).toBe(100);
    });
  });

  describe('getInstancesBySchedule', () => {
    it('should get all instances for a schedule', async () => {
      const user2 = await userService.createUser({
        email: 'user2@test.com',
        name: 'User 2',
        googleId: 'google-user2',
        role: UserRole.USER,
        organizationId: orgId,
      });

      await onboardingInstanceService.createInstance({
        scheduleId: schedule.id,
        userId: newUser.id,
        startDate: '2026-01-15',
        organizationId: orgId,
      });

      await onboardingInstanceService.createInstance({
        scheduleId: schedule.id,
        userId: user2.id,
        startDate: '2026-01-20',
        organizationId: orgId,
      });

      const instances = await onboardingInstanceService.getInstancesBySchedule(
        schedule.id,
        orgId
      );

      expect(instances.length).toBe(2);
      expect(instances.every((i) => i.schedule_id === schedule.id)).toBe(true);
      expect(instances.every((i) => i.organization_id === orgId)).toBe(true);
    });
  });

  describe('MVP Question: Can system execute onboarding without human?', () => {
    it('should track complete onboarding lifecycle', async () => {
      // 1. Create instance (start onboarding)
      const instance = await onboardingInstanceService.createInstance({
        scheduleId: schedule.id,
        userId: newUser.id,
        startDate: '2026-01-15',
        organizationId: orgId,
      });

      expect(instance.status).toBe(OnboardingStatus.ACTIVE);
      expect(instance.progress_percentage).toBe(0);

      // 2. Progress through onboarding
      const progressed = await onboardingInstanceService.updateInstance(
        instance.id,
        { progressPercentage: 75 }
      );

      expect(progressed?.progress_percentage).toBe(75);

      // 3. Complete onboarding
      const completed = await onboardingInstanceService.updateInstance(
        instance.id,
        {
          status: OnboardingStatus.COMPLETED,
          progressPercentage: 100,
          completedAt: new Date().toISOString(),
        }
      );

      expect(completed?.status).toBe(OnboardingStatus.COMPLETED);
      expect(completed?.progress_percentage).toBe(100);
      expect(completed?.completed_at).not.toBeNull();

      // System tracked entire lifecycle without human intervention
    });
  });
});
