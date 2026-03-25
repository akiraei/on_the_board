import { Router, Request } from 'express';
import { requireRole } from '../../middleware/requireRole';
import { UserRole } from '@ontheboard/types/constants';
import type { User } from '@ontheboard/types/models';
import * as userService from '../../services/userService';
import logger from '../../utils/logger.js';
import { validate } from '../../middleware/validate.js';
import { updateUserSlackSchema } from '../../schemas/user.js';

const router = Router();

/**
 * GET /api/app/users
 * Get users in the same organization (MANAGER only)
 */
router.get('/', requireRole([UserRole.MANAGER]), async (req, res) => {
  try {
    const user = (req as Request & { user: User }).user;
    const organizationId = user.organization_id;

    if (!organizationId) {
      return res
        .status(403)
        .json({ error: 'User does not belong to an organization' });
    }

    // Get users in the same organization
    const { pool } = await import('../../db/index.js');
    const result = await pool.query(
      `SELECT id, email, name, avatar_url, role, created_at, slack_user_id
       FROM users 
       WHERE organization_id = $1 
       ORDER BY created_at DESC`,
      [organizationId]
    );

    res.json({
      users: result.rows.map((user) => ({
        id: user.id,
        email: user.email,
        name: user.name,
        avatarUrl: user.avatar_url,
        role: user.role,
        createdAt: user.created_at,
        slackUserId: user.slack_user_id,
      })),
    });
  } catch (error) {
    const user = (req as Request & { user: User }).user;
    logger.error(
      'Get users error',
      {
        organizationId: user?.organization_id ?? undefined,
        userId: user?.id,
        path: req.path,
        method: req.method,
      },
      error as Error
    );
    res.status(500).json({ error: 'Failed to get users' });
  }
});

/**
 * GET /api/app/users/me
 * Get current user profile
 */
router.get('/me', async (req, res) => {
  try {
    const user = (req as Request & { user: User }).user;

    res.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        avatarUrl: user.avatar_url,
        role: user.role,
        organizationId: user.organization_id,
        createdAt: user.created_at,
        slackUserId: user.slack_user_id,
      },
    });
  } catch (error) {
    const user = (req as Request & { user: User }).user;
    logger.error(
      'Get user profile error',
      { userId: user?.id, path: req.path, method: req.method },
      error as Error
    );
    res.status(500).json({ error: 'Failed to get user profile' });
  }
});

/**
 * PUT /api/app/users/me/slack
 * Update current user's Slack User ID
 */
router.put('/me/slack', validate(updateUserSlackSchema), async (req, res) => {
  try {
    const user = (req as Request & { user: User }).user;
    const { slackUserId } = req.body;

    // Update user's slack_user_id
    const updatedUser = await userService.updateUser(user.id, {
      slackUserId: slackUserId,
    });

    if (!updatedUser) {
      return res.status(404).json({ error: 'User not found' });
    }

    logger.info('User Slack ID updated', {
      userId: user.id,
      slackUserId,
    });

    res.json({
      success: true,
      user: {
        id: updatedUser.id,
        slackUserId: updatedUser.slack_user_id,
      },
    });
  } catch (error) {
    const user = (req as Request & { user: User }).user;
    logger.error(
      'Update Slack User ID error',
      { userId: user?.id, path: req.path, method: req.method },
      error as Error
    );
    res.status(500).json({ error: 'Failed to update Slack User ID' });
  }
});

export default router;
