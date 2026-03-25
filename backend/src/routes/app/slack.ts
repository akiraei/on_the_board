import { Router, type Request, type Response } from 'express';
import { authenticate } from '../../middleware/auth.js';
import { requireRole } from '../../middleware/requireRole.js';
import { UserRole } from '@ontheboard/types/constants';
import * as slackConfigService from '../../services/slackConfigService.js';
import logger from '../../utils/logger.js';

const router = Router();

/**
 * Slack OAuth Installation URL
 * 관리자가 Slack 앱을 조직 워크스페이스에 설치할 수 있도록 리다이렉트
 *
 * GET /api/slack/install
 * Authorization: Bearer token (ADMIN only)
 */
router.get(
  '/install',
  authenticate,
  requireRole([UserRole.MANAGER]),
  (req: Request, res: Response) => {
    const user = (req as Request & { user: any }).user;
    if (!user?.organization_id) {
      return res.status(400).json({ error: 'Organization not found' });
    }

    const clientId = process.env.SLACK_CLIENT_ID;
    const redirectUri =
      process.env.SLACK_REDIRECT_URI ||
      `${process.env.BACKEND_URL}/api/slack/oauth/callback`;

    if (!clientId) {
      logger.error('SLACK_CLIENT_ID not configured');
      return res
        .status(500)
        .json({ error: 'Slack integration not configured' });
    }

    // Slack OAuth 2.0 URL
    // state에 organizationId를 인코딩하여 콜백에서 사용
    const state = Buffer.from(
      JSON.stringify({
        organizationId: user.organization_id,
        userId: user.id,
      })
    ).toString('base64');

    const scopes = [
      'chat:write', // DM 전송
      'users:read', // 사용자 정보 조회
      'users:read.email', // 이메일로 사용자 찾기
    ].join(',');

    const installUrl = `https://slack.com/oauth/v2/authorize?client_id=${clientId}&scope=${scopes}&redirect_uri=${encodeURIComponent(redirectUri)}&state=${state}`;

    res.json({
      installUrl,
    });
  }
);

/**
 * Slack OAuth Callback
 * Slack 설치 완료 후 토큰을 받아 저장
 *
 * GET /api/slack/oauth/callback?code=...&state=...
 */
router.get('/oauth/callback', async (req: Request, res: Response) => {
  const { code, state, error } = req.query;

  if (error) {
    logger.error('Slack OAuth error', { error });
    return res.status(400).send(`
      <html>
        <body>
          <h1>Slack Installation Failed</h1>
          <p>Error: ${error}</p>
          <p><a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}">Return to App</a></p>
        </body>
      </html>
    `);
  }

  if (!code || !state) {
    return res.status(400).send(`
      <html>
        <body>
          <h1>Invalid Request</h1>
          <p>Missing code or state parameter</p>
        </body>
      </html>
    `);
  }

  try {
    // Decode state to get organizationId
    const stateData = JSON.parse(
      Buffer.from(state as string, 'base64').toString('utf-8')
    );
    const { organizationId } = stateData;

    if (!organizationId) {
      throw new Error('organizationId not found in state');
    }

    // Exchange code for access token
    const clientId = process.env.SLACK_CLIENT_ID;
    const clientSecret = process.env.SLACK_CLIENT_SECRET;
    const redirectUri =
      process.env.SLACK_REDIRECT_URI ||
      `${process.env.BACKEND_URL}/api/slack/oauth/callback`;

    if (!clientId || !clientSecret) {
      throw new Error('Slack OAuth credentials not configured');
    }

    const axios = (await import('axios')).default;
    const tokenResponse = await axios.post(
      'https://slack.com/api/oauth.v2.access',
      new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        code: code as string,
        redirect_uri: redirectUri,
      }),
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
      }
    );

    const data = tokenResponse.data;

    if (!data.ok) {
      throw new Error(data.error || 'Slack OAuth failed');
    }

    // Save Slack configuration for the organization
    await slackConfigService.saveSlackConfig({
      organizationId,
      slackTeamId: data.team.id,
      slackBotToken: data.access_token,
      slackBotUserId: data.bot_user_id,
    });

    logger.info('Slack app installed successfully', {
      organizationId,
      slackTeamId: data.team.id,
      slackTeamName: data.team.name,
    });

    // Success page with redirect
    res.send(`
      <html>
        <head>
          <meta http-equiv="refresh" content="3;url=${process.env.FRONTEND_URL || 'http://localhost:3000'}/settings" />
        </head>
        <body>
          <h1>✅ Slack Integration Successful!</h1>
          <p>Workspace: <strong>${data.team.name}</strong></p>
          <p>Redirecting to settings...</p>
          <p>If not redirected, <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/settings">click here</a></p>
        </body>
      </html>
    `);
  } catch (error) {
    logger.error('Failed to complete Slack OAuth', error as Error);
    res.status(500).send(`
      <html>
        <body>
          <h1>Slack Installation Failed</h1>
          <p>Error: ${error instanceof Error ? error.message : 'Unknown error'}</p>
          <p><a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}">Return to App</a></p>
        </body>
      </html>
    `);
  }
});

/**
 * Get Slack Configuration Status
 * 현재 조직의 Slack 연동 상태 확인
 *
 * GET /api/slack/status
 * Authorization: Bearer token (ADMIN only)
 */
router.get(
  '/status',
  authenticate,
  requireRole([UserRole.MANAGER]),
  async (req: Request, res: Response) => {
    const user = (req as Request & { user: any }).user;
    if (!user?.organization_id) {
      return res.status(400).json({ error: 'Organization not found' });
    }

    try {
      const config = await slackConfigService.getSlackConfig(
        user.organization_id
      );

      if (!config) {
        return res.json({
          configured: false,
          message: 'Slack not configured for this organization',
        });
      }

      res.json({
        configured: true,
        slackTeamId: config.slack_team_id,
        installedAt: config.installed_at,
      });
    } catch (error) {
      logger.error('Failed to get Slack status', error as Error);
      res.status(500).json({ error: 'Failed to get Slack status' });
    }
  }
);

/**
 * Remove Slack Integration
 * 조직의 Slack 연동 제거
 *
 * DELETE /api/slack/config
 * Authorization: Bearer token (ADMIN only)
 */
router.delete(
  '/config',
  authenticate,
  requireRole([UserRole.MANAGER]),
  async (req: Request, res: Response) => {
    const user = (req as Request & { user: any }).user;
    if (!user?.organization_id) {
      return res.status(400).json({ error: 'Organization not found' });
    }

    try {
      const deleted = await slackConfigService.deleteSlackConfig(
        user.organization_id
      );

      if (!deleted) {
        return res.status(404).json({ error: 'Slack configuration not found' });
      }

      logger.info('Slack integration removed', {
        organizationId: user.organization_id,
        userId: user.id,
      });

      res.json({
        success: true,
        message: 'Slack integration removed successfully',
      });
    } catch (error) {
      logger.error('Failed to remove Slack config', error as Error);
      res.status(500).json({ error: 'Failed to remove Slack configuration' });
    }
  }
);

export default router;
