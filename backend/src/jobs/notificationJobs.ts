import cron from 'node-cron';
import logger from '../utils/logger.js';
import * as userService from '../services/userService';
import * as eventResultService from '../services/eventResultService';
import * as slackNotificationService from '../services/slackNotificationService';
import { EventResultStatus } from '@ontheboard/types/constants';
import type { EventResult } from '@ontheboard/types/models';

// Extended EventResult type with joined data
interface EventResultWithDetails extends EventResult {
  onboarding_instance?: {
    user_id: string;
    schedule_id: string;
  };
  event?: {
    title: string;
    type: string;
  };
  scheduled_date?: string;
}

/**
 * Daily morning notification job (runs at 9 AM every day)
 * Sends users their tasks for the day via Slack
 */
export function startDailyMorningNotifications() {
  // Run at 9:00 AM every day
  const schedule = process.env.MORNING_NOTIFICATION_SCHEDULE || '0 9 * * *';

  cron.schedule(schedule, async () => {
    logger.info('Running daily morning notifications job');

    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);

      // Get all pending event results scheduled for today
      const todaysEvents = (await eventResultService.getEventResultsByDateRange(
        today,
        tomorrow,
        EventResultStatus.PENDING
      )) as EventResultWithDetails[];

      // Group by user
      const eventsByUser = new Map<string, any[]>();
      for (const eventResult of todaysEvents) {
        const instance = eventResult.onboarding_instance;
        if (!instance) continue;

        const userId = instance.user_id;
        if (!eventsByUser.has(userId)) {
          eventsByUser.set(userId, []);
        }

        eventsByUser.get(userId)!.push({
          title: eventResult.event?.title || 'Unknown Event',
          type: eventResult.event?.type || 'TASK',
          scheduledDate: eventResult.scheduled_date || today.toISOString(),
        });
      }

      // Send notifications to each user
      let successCount = 0;
      let failCount = 0;

      for (const [userId, tasks] of eventsByUser.entries()) {
        const user = await userService.findById(userId);
        if (!user || !user.organization_id) continue;

        const success = await slackNotificationService.notifyTodaysTasks(
          user,
          tasks
        );
        if (success) {
          successCount++;
        } else {
          failCount++;
        }
      }

      logger.info('Daily morning notifications completed', {
        totalUsers: eventsByUser.size,
        successCount,
        failCount,
      });
    } catch (error) {
      logger.error(
        'Daily morning notifications job failed',
        {},
        error as Error
      );
    }
  });

  logger.info('Daily morning notifications job scheduled', { schedule });
}

/**
 * Daily reminder for incomplete tasks (runs at 5 PM every day)
 */
export function startDailyIncompleteTaskReminders() {
  // Run at 5:00 PM every day
  const schedule = process.env.REMINDER_NOTIFICATION_SCHEDULE || '0 17 * * *';

  cron.schedule(schedule, async () => {
    logger.info('Running daily incomplete task reminders job');

    try {
      const now = new Date();

      // Get all overdue event results (scheduled before today and still pending)
      const overdueEvents =
        (await eventResultService.getOverdueEventResults()) as EventResultWithDetails[];

      // Group by user
      const overdueByUser = new Map<string, any[]>();
      for (const eventResult of overdueEvents) {
        const instance = eventResult.onboarding_instance;
        if (!instance) continue;

        const userId = instance.user_id;
        if (!overdueByUser.has(userId)) {
          overdueByUser.set(userId, []);
        }

        const scheduledDate = new Date(eventResult.scheduled_date || now);
        const daysOverdue = Math.floor(
          (now.getTime() - scheduledDate.getTime()) / (1000 * 60 * 60 * 24)
        );

        overdueByUser.get(userId)!.push({
          title: eventResult.event?.title || 'Unknown Event',
          type: eventResult.event?.type || 'TASK',
          scheduledDate: eventResult.scheduled_date || now.toISOString(),
          daysOverdue,
        });
      }

      // Send notifications to each user
      let successCount = 0;
      let failCount = 0;

      for (const [userId, tasks] of overdueByUser.entries()) {
        const user = await userService.findById(userId);
        if (!user || !user.organization_id) continue;

        const success = await slackNotificationService.notifyIncompleteTasks(
          user,
          tasks
        );
        if (success) {
          successCount++;
        } else {
          failCount++;
        }
      }

      logger.info('Daily incomplete task reminders completed', {
        totalUsers: overdueByUser.size,
        successCount,
        failCount,
      });
    } catch (error) {
      logger.error(
        'Daily incomplete task reminders job failed',
        {},
        error as Error
      );
    }
  });

  logger.info('Daily incomplete task reminders job scheduled', { schedule });
}

/**
 * Start all scheduled jobs
 */
export function startAllJobs() {
  startDailyMorningNotifications();
  startDailyIncompleteTaskReminders();
  logger.info('All scheduled jobs started');
}
