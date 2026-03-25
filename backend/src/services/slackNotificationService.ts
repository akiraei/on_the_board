import { WebClient } from '@slack/web-api';
import logger from '../utils/logger.js';
import * as userService from './userService';
import * as slackConfigService from './slackConfigService.js';
import type { User } from '@ontheboard/types/models';

export interface SlackNotification {
  userId: string;
  message: string;
  blocks?: any[];
  organizationId: string;
}

/**
 * Get organization-specific Slack client
 * 각 조직의 Slack Bot Token을 사용하여 WebClient 생성
 */
export async function getSlackClientForOrganization(
  organizationId: string
): Promise<WebClient | null> {
  try {
    const config = await slackConfigService.getSlackConfig(organizationId);
    if (!config || !config.slack_bot_token) {
      return null;
    }

    return new WebClient(config.slack_bot_token);
  } catch (error) {
    logger.error(
      'Failed to get Slack client for organization',
      { organizationId },
      error as Error
    );
    return null;
  }
}

/**
 * Send a direct message to a user via Slack
 *
 * 🔹 Slack App 방식 (권장):
 *   - 개별 사용자에게 DM 전송 가능
 *   - SLACK_BOT_TOKEN 필요
 *   - user.slack_user_id에 Slack User ID 저장 (예: U01234ABC)
 *
 * 🔹 Webhook 방식 (대안):
 *   - 특정 채널에만 알림 전송
 *   - SLACK_WEBHOOK_URL 필요
 *   - 멘션으로 사용자 태그
 */
export async function sendDirectMessage(
  notification: SlackNotification
): Promise<boolean> {
  try {
    const user = await userService.findById(notification.userId);
    if (!user) {
      logger.warn('User not found', {
        userId: notification.userId,
        organizationId: notification.organizationId,
      });
      return false;
    }

    // 조직별 Slack Client 가져오기 (Multi-tenant 지원)
    const slack = await getSlackClientForOrganization(
      notification.organizationId
    );

    // Slack App 방식 (Bot Token 사용)
    if (slack && user.slack_user_id) {
      try {
        await slack.chat.postMessage({
          channel: user.slack_user_id, // Slack User ID (예: U01234ABC)
          text: notification.message,
          blocks: notification.blocks,
        });

        logger.info('Slack DM sent via App', {
          userId: notification.userId,
          slackUserId: user.slack_user_id,
          organizationId: notification.organizationId,
        });

        return true;
      } catch (slackError: any) {
        // Slack API 에러 (예: user_not_found, channel_not_found)
        logger.error(
          'Slack App API error',
          {
            userId: notification.userId,
            slackUserId: user.slack_user_id,
            slackError: slackError.message,
          },
          slackError as Error
        );
        // Webhook 방식으로 fallback 시도
      }
    }

    // Webhook 방식 (대안) - 공용 채널에 멘션
    const webhookUrl = process.env.SLACK_WEBHOOK_URL;
    if (webhookUrl && user.slack_user_id) {
      const payload = {
        text: `<@${user.slack_user_id}> ${notification.message}`,
        blocks: notification.blocks?.map((block) => {
          // text 블록에 멘션 추가
          if (block.type === 'section' && block.text?.text) {
            return {
              ...block,
              text: {
                ...block.text,
                text: `<@${user.slack_user_id}> ${block.text.text}`,
              },
            };
          }
          return block;
        }),
      };

      const axios = (await import('axios')).default;
      await axios.post(webhookUrl, payload);

      logger.info('Slack notification sent via Webhook', {
        userId: notification.userId,
        slackUserId: user.slack_user_id,
        organizationId: notification.organizationId,
      });

      return true;
    }

    logger.warn('Slack not configured (no Bot Token or Webhook URL)', {
      userId: notification.userId,
      hasSlackUserId: !!user.slack_user_id,
      hasBotToken: !!process.env.SLACK_BOT_TOKEN,
      hasWebhookUrl: !!process.env.SLACK_WEBHOOK_URL,
    });

    return false;
  } catch (error) {
    logger.error(
      'Failed to send Slack notification',
      {
        userId: notification.userId,
        organizationId: notification.organizationId,
      },
      error as Error
    );
    return false;
  }
}

/**
 * Send notification about today's tasks
 */
export async function notifyTodaysTasks(
  user: User,
  tasks: Array<{ title: string; type: string; scheduledDate: string }>
): Promise<boolean> {
  if (tasks.length === 0) {
    return false;
  }

  const taskList = tasks
    .map((task, index) => `${index + 1}. *${task.title}* (${task.type})`)
    .join('\n');

  const message = `Good morning! You have ${tasks.length} task${tasks.length > 1 ? 's' : ''} scheduled for today:\n\n${taskList}`;

  const blocks = [
    {
      type: 'header',
      text: {
        type: 'plain_text',
        text: "📋 Today's Tasks",
        emoji: true,
      },
    },
    {
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: message,
      },
    },
    {
      type: 'actions',
      elements: [
        {
          type: 'button',
          text: {
            type: 'plain_text',
            text: 'View Dashboard',
            emoji: true,
          },
          url: `${process.env.FRONTEND_URL}/dashboard`,
          action_id: 'view_dashboard',
        },
      ],
    },
  ];

  return sendDirectMessage({
    userId: user.id,
    message,
    blocks,
    organizationId: user.organization_id!,
  });
}

/**
 * Send notification about overdue/incomplete tasks
 */
export async function notifyIncompleteTasks(
  user: User,
  incompleteTasks: Array<{
    title: string;
    type: string;
    scheduledDate: string;
    daysOverdue: number;
  }>
): Promise<boolean> {
  if (incompleteTasks.length === 0) {
    return false;
  }

  const taskList = incompleteTasks
    .map(
      (task, index) =>
        `${index + 1}. *${task.title}* (${task.type}) - ${task.daysOverdue} day${task.daysOverdue > 1 ? 's' : ''} overdue`
    )
    .join('\n');

  const message = `⚠️ You have ${incompleteTasks.length} incomplete task${incompleteTasks.length > 1 ? 's' : ''}:\n\n${taskList}`;

  const blocks = [
    {
      type: 'header',
      text: {
        type: 'plain_text',
        text: '⚠️ Incomplete Tasks',
        emoji: true,
      },
    },
    {
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: message,
      },
    },
    {
      type: 'actions',
      elements: [
        {
          type: 'button',
          text: {
            type: 'plain_text',
            text: 'Complete Tasks',
            emoji: true,
          },
          url: `${process.env.FRONTEND_URL}/dashboard`,
          action_id: 'complete_tasks',
          style: 'danger',
        },
      ],
    },
  ];

  return sendDirectMessage({
    userId: user.id,
    message,
    blocks,
    organizationId: user.organization_id!,
  });
}

/**
 * Send notification about upcoming event (1 day reminder)
 */
export async function notifyUpcomingEvent(
  user: User,
  event: {
    title: string;
    type: string;
    description?: string;
    scheduledDate: string;
  }
): Promise<boolean> {
  const message = `⏰ Reminder: *${event.title}* is scheduled for tomorrow.\n\n${event.description || ''}`;

  const blocks = [
    {
      type: 'header',
      text: {
        type: 'plain_text',
        text: '⏰ Upcoming Event',
        emoji: true,
      },
    },
    {
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: message,
      },
    },
  ];

  return sendDirectMessage({
    userId: user.id,
    message,
    blocks,
    organizationId: user.organization_id!,
  });
}
