import { describe, it, expect, beforeEach } from '@jest/globals';
import { pool } from '../../../db/index.js';
import * as scheduleService from '../../../services/scheduleService.js';
import * as userService from '../../../services/userService.js';
import { UserRole } from '@ontheboard/types/constants';
import type { User } from '@ontheboard/types/models';
import '../../helpers/setup.js';

describe('ScheduleService - Multi-Tenant', () => {
  let orgAId: string;
  let orgBId: string;
  let managerA: User;
  let managerB: User;

  beforeEach(async () => {
    // Create organizations
    const orgAResult = await pool.query(
      `INSERT INTO organizations (name, domain) VALUES ($1, $2) RETURNING id`,
      ['Test Org A', 'orga.test.com']
    );
    orgAId = orgAResult.rows[0].id;

    const orgBResult = await pool.query(
      `INSERT INTO organizations (name, domain) VALUES ($1, $2) RETURNING id`,
      ['Test Org B', 'orgb.test.com']
    );
    orgBId = orgBResult.rows[0].id;

    // Create managers
    managerA = await userService.createUser({
      email: 'manager@orga.test.com',
      name: 'Manager A',
      googleId: 'google-manager-a',
      role: UserRole.MANAGER,
      organizationId: orgAId,
    });

    managerB = await userService.createUser({
      email: 'manager@orgb.test.com',
      name: 'Manager B',
      googleId: 'google-manager-b',
      role: UserRole.MANAGER,
      organizationId: orgBId,
    });
  });

  describe('createSchedule', () => {
    it('should create schedule with organization_id', async () => {
      const schedule = await scheduleService.createSchedule({
        name: 'Developer Onboarding',
        description: 'Standard onboarding for developers',
        organizationId: orgAId,
        createdBy: managerA.id,
      });

      expect(schedule.id).toBeDefined();
      expect(schedule.name).toBe('Developer Onboarding');
      expect(schedule.organization_id).toBe(orgAId);
      expect(schedule.created_by).toBe(managerA.id);
      expect(schedule.is_active).toBe(true);
    });

    it('should create schedule without description', async () => {
      const schedule = await scheduleService.createSchedule({
        name: 'Simple Schedule',
        organizationId: orgAId,
        createdBy: managerA.id,
      });

      expect(schedule.description).toBeNull();
    });

    it('should throw error if organizationId is missing', async () => {
      await expect(
        scheduleService.createSchedule({
          name: 'Bad Schedule',
          organizationId: '', // Empty organization
          createdBy: managerA.id,
        })
      ).rejects.toThrow();
    });
  });

  describe('findById', () => {
    let scheduleA1Id: string;

    beforeEach(async () => {
      const schedule = await scheduleService.createSchedule({
        name: 'Test Schedule A',
        organizationId: orgAId,
        createdBy: managerA.id,
      });
      scheduleA1Id = schedule.id;
    });

    it('should find schedule by id', async () => {
      const found = await scheduleService.findById(scheduleA1Id);

      expect(found).toBeDefined();
      expect(found?.id).toBe(scheduleA1Id);
      expect(found?.organization_id).toBe(orgAId);
    });

    it('should return null for non-existent schedule', async () => {
      const found = await scheduleService.findById(
        '00000000-0000-0000-0000-000000000000'
      );
      expect(found).toBeNull();
    });
  });

  describe('getAllSchedules - Organization Filtering', () => {
    beforeEach(async () => {
      // Create schedules for Org A
      await scheduleService.createSchedule({
        name: 'Schedule A1',
        organizationId: orgAId,
        createdBy: managerA.id,
      });

      await scheduleService.createSchedule({
        name: 'Schedule A2',
        organizationId: orgAId,
        createdBy: managerA.id,
      });

      // Create schedules for Org B
      await scheduleService.createSchedule({
        name: 'Schedule B1',
        organizationId: orgBId,
        createdBy: managerB.id,
      });
    });

    it('should return only schedules for Organization A', async () => {
      const result = await scheduleService.getAllSchedules({
        organizationId: orgAId,
      });

      expect(result.schedules.length).toBe(2);
      expect(result.schedules.every((s) => s.organization_id === orgAId)).toBe(
        true
      );
      expect(result.schedules.map((s) => s.name)).toContain('Schedule A1');
      expect(result.schedules.map((s) => s.name)).toContain('Schedule A2');
    });

    it('should return only schedules for Organization B', async () => {
      const result = await scheduleService.getAllSchedules({
        organizationId: orgBId,
      });

      expect(result.schedules.length).toBe(1);
      expect(result.schedules[0].organization_id).toBe(orgBId);
      expect(result.schedules[0].name).toBe('Schedule B1');
    });

    it('should return all schedules when no organizationId filter', async () => {
      const result = await scheduleService.getAllSchedules({});

      expect(result.schedules.length).toBe(3);
    });

    it('should respect pagination', async () => {
      const page1 = await scheduleService.getAllSchedules({
        organizationId: orgAId,
        limit: 1,
        offset: 0,
      });

      const page2 = await scheduleService.getAllSchedules({
        organizationId: orgAId,
        limit: 1,
        offset: 1,
      });

      expect(page1.schedules.length).toBe(1);
      expect(page2.schedules.length).toBe(1);
      expect(page1.schedules[0].id).not.toBe(page2.schedules[0].id);
    });
  });

  describe('updateSchedule', () => {
    let scheduleId: string;

    beforeEach(async () => {
      const schedule = await scheduleService.createSchedule({
        name: 'Original Name',
        organizationId: orgAId,
        createdBy: managerA.id,
      });
      scheduleId = schedule.id;
    });

    it('should update schedule name', async () => {
      const updated = await scheduleService.updateSchedule(scheduleId, {
        name: 'Updated Name',
      });

      expect(updated).toBeDefined();
      expect(updated!.name).toBe('Updated Name');
    });

    it('should update schedule description', async () => {
      const updated = await scheduleService.updateSchedule(scheduleId, {
        description: 'New description',
      });

      expect(updated).toBeDefined();
      expect(updated!.description).toBe('New description');
    });

    it('should update is_active status', async () => {
      const updated = await scheduleService.updateSchedule(scheduleId, {
        isActive: false,
      });

      expect(updated).toBeDefined();
      expect(updated!.is_active).toBe(false);
    });

    it('should preserve organization_id on update', async () => {
      const updated = await scheduleService.updateSchedule(scheduleId, {
        name: 'New Name',
      });

      expect(updated).toBeDefined();
      expect(updated!.organization_id).toBe(orgAId);
    });
  });

  describe('deleteSchedule', () => {
    let scheduleId: string;

    beforeEach(async () => {
      const schedule = await scheduleService.createSchedule({
        name: 'To Delete',
        organizationId: orgAId,
        createdBy: managerA.id,
      });
      scheduleId = schedule.id;
    });

    it('should delete schedule successfully', async () => {
      await scheduleService.deleteSchedule(scheduleId);

      const found = await scheduleService.findById(scheduleId);
      expect(found).toBeNull();
    });
  });

  describe('Organization Isolation', () => {
    let scheduleAId: string;
    let scheduleBId: string;

    beforeEach(async () => {
      const scheduleA = await scheduleService.createSchedule({
        name: 'Schedule A',
        organizationId: orgAId,
        createdBy: managerA.id,
      });
      scheduleAId = scheduleA.id;

      const scheduleB = await scheduleService.createSchedule({
        name: 'Schedule B',
        organizationId: orgBId,
        createdBy: managerB.id,
      });
      scheduleBId = scheduleB.id;
    });

    it('Manager A should not see Schedule B in filtered query', async () => {
      const result = await scheduleService.getAllSchedules({
        organizationId: orgAId,
      });

      expect(
        result.schedules.find((s) => s.id === scheduleBId)
      ).toBeUndefined();
    });

    it('Manager B should not see Schedule A in filtered query', async () => {
      const result = await scheduleService.getAllSchedules({
        organizationId: orgBId,
      });

      expect(
        result.schedules.find((s) => s.id === scheduleAId)
      ).toBeUndefined();
    });
  });
});
