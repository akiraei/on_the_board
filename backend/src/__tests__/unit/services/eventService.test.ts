import { describe, it, expect, beforeEach } from '@jest/globals';
import { pool } from '../../../db/index.js';
import * as eventService from '../../../services/eventService.js';
import * as scheduleService from '../../../services/scheduleService.js';
import * as userService from '../../../services/userService.js';
import { UserRole, EventType } from '@ontheboard/types/constants';
import type { User, Schedule } from '@ontheboard/types/models';
import '../../helpers/setup.js';

describe('EventService - Time-Based Event System', () => {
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
  });

  describe('createEvent - MVP Core: Time-based Events', () => {
    it('should create event with relative time (daysOffset)', async () => {
      const event = await eventService.createEvent({
        scheduleId: schedule.id,
        title: 'Day 1 Quiz',
        description: 'Complete Day 1 quiz',
        type: EventType.QUIZ,
        daysOffset: 0, // Day 1 = start_date + 0
        timeOfDay: '14:00',
        durationMinutes: 30,
      });

      expect(event.id).toBeDefined();
      expect(event.schedule_id).toBe(schedule.id);
      expect(event.title).toBe('Day 1 Quiz');
      expect(event.type).toBe(EventType.QUIZ);
      expect(event.days_offset).toBe(0);
      expect(event.time_of_day).toBe('14:00:00');
      expect(event.duration_minutes).toBe(30);
    });

    it('should create quiz event', async () => {
      const event = await eventService.createEvent({
        scheduleId: schedule.id,
        title: 'Product Knowledge Quiz',
        type: EventType.QUIZ,
        daysOffset: 3,
        metadata: {
          question_ids: ['q1', 'q2', 'q3'],
        } as any,
      });

      expect(event.type).toBe(EventType.QUIZ);
      expect(event.metadata).toHaveProperty('question_ids');
    });

    it('should create meeting event', async () => {
      const event = await eventService.createEvent({
        scheduleId: schedule.id,
        title: 'First 1:1 with Manager',
        description: 'Initial check-in meeting',
        type: EventType.MEETING,
        daysOffset: 1,
        timeOfDay: '10:00',
        durationMinutes: 30,
        metadata: {
          agenda: '1on1 check-in',
          attendees: ['manager', 'newUser'],
        },
      });

      expect(event.type).toBe(EventType.MEETING);
      expect(event.days_offset).toBe(1);
      expect(event.metadata).toHaveProperty('agenda');
    });

    it('should create checkin event', async () => {
      const event = await eventService.createEvent({
        scheduleId: schedule.id,
        title: 'Week 1 Check-in',
        type: EventType.TASK,
        daysOffset: 7,
        timeOfDay: '15:00',
      });

      expect(event.type).toBe(EventType.TASK);
      expect(event.days_offset).toBe(7);
    });

    it('should create task event', async () => {
      const event = await eventService.createEvent({
        scheduleId: schedule.id,
        title: 'Complete Environment Setup',
        description: 'Install tools and configure workspace',
        type: EventType.TASK,
        daysOffset: 0,
        metadata: {
          instructions: 'Install git, docker, vscode',
          submission_required: true,
        },
      });

      expect(event.type).toBe(EventType.TASK);
      expect(event.metadata).toHaveProperty('instructions');
    });

    it('should set reminder defaults', async () => {
      const event = await eventService.createEvent({
        scheduleId: schedule.id,
        title: 'Important Meeting',
        type: EventType.MEETING,
        daysOffset: 5,
      });

      expect(event.send_reminder).toBe(true);
      expect(event.reminder_hours_before).toBe(24);
    });

    it('should allow custom reminder settings', async () => {
      const event = await eventService.createEvent({
        scheduleId: schedule.id,
        title: 'Urgent Task',
        type: EventType.TASK,
        daysOffset: 1,
        sendReminder: true,
        reminderHoursBefore: 2,
      });

      expect(event.send_reminder).toBe(true);
      expect(event.reminder_hours_before).toBe(2);
    });
  });

  describe('getEventsBySchedule - Time Ordering', () => {
    it('should return events ordered by daysOffset and orderIndex', async () => {
      // Create events in random order
      await eventService.createEvent({
        scheduleId: schedule.id,
        title: 'Week 2 Task',
        type: EventType.TASK,
        daysOffset: 14,
        orderIndex: 0,
      });

      await eventService.createEvent({
        scheduleId: schedule.id,
        title: 'Day 1 Quiz',
        type: EventType.QUIZ,
        daysOffset: 0,
        orderIndex: 1,
      });

      await eventService.createEvent({
        scheduleId: schedule.id,
        title: 'Day 1 Meeting',
        type: EventType.MEETING,
        daysOffset: 0,
        orderIndex: 0,
      });

      await eventService.createEvent({
        scheduleId: schedule.id,
        title: 'Week 1 Check-in',
        type: EventType.TASK,
        daysOffset: 7,
        orderIndex: 0,
      });

      const events = await eventService.getEventsBySchedule(schedule.id);

      expect(events.length).toBe(4);
      // Should be ordered: Day 1 Meeting (0,0), Day 1 Quiz (0,1), Week 1 (7,0), Week 2 (14,0)
      expect(events[0].title).toBe('Day 1 Meeting');
      expect(events[1].title).toBe('Day 1 Quiz');
      expect(events[2].title).toBe('Week 1 Check-in');
      expect(events[3].title).toBe('Week 2 Task');
    });
  });

  describe('getEventsByType', () => {
    beforeEach(async () => {
      await eventService.createEvent({
        scheduleId: schedule.id,
        title: 'Quiz 1',
        type: EventType.QUIZ,
        daysOffset: 0,
      });

      await eventService.createEvent({
        scheduleId: schedule.id,
        title: 'Quiz 2',
        type: EventType.QUIZ,
        daysOffset: 3,
      });

      await eventService.createEvent({
        scheduleId: schedule.id,
        title: 'Meeting 1',
        type: EventType.MEETING,
        daysOffset: 1,
      });
    });

    it('should filter events by type', async () => {
      const quizzes = await eventService.getEventsByType(
        schedule.id,
        EventType.QUIZ
      );

      expect(quizzes.length).toBe(2);
      expect(quizzes.every((e) => e.type === EventType.QUIZ)).toBe(true);
    });

    it('should return empty array for non-existent type', async () => {
      const tasks = await eventService.getEventsByType(
        schedule.id,
        EventType.TASK
      );

      expect(tasks.length).toBe(0);
    });
  });

  describe('updateEvent', () => {
    it('should update event properties', async () => {
      const event = await eventService.createEvent({
        scheduleId: schedule.id,
        title: 'Original Title',
        type: EventType.TASK,
        daysOffset: 5,
      });

      const updated = await eventService.updateEvent(event.id, {
        title: 'Updated Title',
        daysOffset: 7,
        timeOfDay: '14:00',
      });

      expect(updated?.title).toBe('Updated Title');
      expect(updated?.days_offset).toBe(7);
      expect(updated?.time_of_day).toBe('14:00:00');
    });
  });

  describe('deleteEvent', () => {
    it('should soft delete event', async () => {
      const event = await eventService.createEvent({
        scheduleId: schedule.id,
        title: 'To Be Deleted',
        type: EventType.TASK,
        daysOffset: 1,
      });

      await eventService.deleteEvent(event.id);

      const found = await eventService.findById(event.id);
      expect(found).toBeNull();
    });

    it('should not return deleted events in schedule query', async () => {
      const event1 = await eventService.createEvent({
        scheduleId: schedule.id,
        title: 'Event 1',
        type: EventType.TASK,
        daysOffset: 1,
      });

      await eventService.createEvent({
        scheduleId: schedule.id,
        title: 'Event 2',
        type: EventType.TASK,
        daysOffset: 2,
      });

      await eventService.deleteEvent(event1.id);

      const events = await eventService.getEventsBySchedule(schedule.id);
      expect(events.length).toBe(1);
      expect(events[0].title).toBe('Event 2');
    });
  });

  describe('MVP Question: Are events managed as time-based schedule?', () => {
    it('should create complete onboarding timeline', async () => {
      // Day 0: Environment setup
      await eventService.createEvent({
        scheduleId: schedule.id,
        title: 'Environment Setup',
        type: EventType.TASK,
        daysOffset: 0,
        orderIndex: 0,
      });

      // Day 1: First meeting and quiz
      await eventService.createEvent({
        scheduleId: schedule.id,
        title: 'Welcome Meeting',
        type: EventType.MEETING,
        daysOffset: 1,
        timeOfDay: '10:00',
        orderIndex: 0,
      });

      await eventService.createEvent({
        scheduleId: schedule.id,
        title: 'Company Culture Quiz',
        type: EventType.QUIZ,
        daysOffset: 1,
        timeOfDay: '14:00',
        orderIndex: 1,
      });

      // Week 1: Check-in
      await eventService.createEvent({
        scheduleId: schedule.id,
        title: 'Week 1 Check-in',
        type: EventType.TASK,
        daysOffset: 7,
      });

      const timeline = await eventService.getEventsBySchedule(schedule.id);

      expect(timeline.length).toBe(4);
      // Verify time-based ordering
      expect(timeline[0].days_offset).toBe(0);
      expect(timeline[1].days_offset).toBe(1);
      expect(timeline[2].days_offset).toBe(1);
      expect(timeline[3].days_offset).toBe(7);

      // Verify event types are mixed (not just quizzes)
      const types = timeline.map((e) => e.type);
      expect(types).toContain(EventType.TASK);
      expect(types).toContain(EventType.MEETING);
      expect(types).toContain(EventType.QUIZ);
    });

    it('should support reminder system for all events', async () => {
      const events = [
        await eventService.createEvent({
          scheduleId: schedule.id,
          title: 'Task with reminder',
          type: EventType.TASK,
          daysOffset: 1,
          sendReminder: true,
          reminderHoursBefore: 24,
        }),
        await eventService.createEvent({
          scheduleId: schedule.id,
          title: 'Meeting with early reminder',
          type: EventType.MEETING,
          daysOffset: 2,
          sendReminder: true,
          reminderHoursBefore: 2,
        }),
        await eventService.createEvent({
          scheduleId: schedule.id,
          title: 'Quiz without reminder',
          type: EventType.QUIZ,
          daysOffset: 3,
          sendReminder: false,
        }),
      ];

      expect(events[0].send_reminder).toBe(true);
      expect(events[0].reminder_hours_before).toBe(24);
      expect(events[1].send_reminder).toBe(true);
      expect(events[1].reminder_hours_before).toBe(2);
      expect(events[2].send_reminder).toBe(false);
    });
  });
});
