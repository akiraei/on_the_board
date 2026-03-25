import { Router, Request } from 'express';
import type { User } from '@ontheboard/types/models';
import * as userService from '../../services/userService';
import logger from '../../utils/logger.js';

const router = Router();

/**
 * GET /api/backoffice/users
 * Get all users across all organizations (STAFF only)
 */
router.get('/', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit as string) || 50;
    const offset = parseInt(req.query.offset as string) || 0;

    const result = await userService.getAllUsers(limit, offset);

    res.json({
      users: result.users.map((user) => ({
        id: user.id,
        email: user.email,
        name: user.name,
        avatarUrl: user.avatar_url,
        role: user.role,
        organizationId: user.organization_id,
        createdAt: user.created_at,
        slackUserId: user.slack_user_id,
      })),
    });
  } catch (error) {
    const user = (req as Request & { user: User }).user;
    logger.error(
      'Get users error',
      { userId: user?.id, path: req.path, method: req.method },
      error as Error
    );
    res.status(500).json({ error: 'Failed to get users' });
  }
});

/**
 * PATCH /api/backoffice/users/:userId/role
 * Update user role (STAFF only)
 */
router.patch('/:userId/role', async (req, res) => {
  try {
    const { userId } = req.params;
    const { role } = req.body;

    if (!role) {
      return res.status(400).json({ error: 'Role is required' });
    }

    const user = await userService.findById(userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Update role via userService (needs to be added to userService)
    const { pool } = await import('../../db/index.js');
    const result = await pool.query(
      'UPDATE users SET role = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
      [role, userId]
    );

    res.json({
      user: {
        id: result.rows[0].id,
        email: result.rows[0].email,
        name: result.rows[0].name,
        role: result.rows[0].role,
        organizationId: result.rows[0].organization_id,
      },
    });
  } catch (error) {
    const user = (req as unknown as Request & { user: User }).user;
    logger.error(
      'Update user role error',
      {
        userId: user?.id,
        targetUserId: req.params.userId,
        path: req.path,
        method: req.method,
      },
      error as Error
    );
    res.status(500).json({ error: 'Failed to update user role' });
  }
});

/**
 * PATCH /api/backoffice/users/:userId/organization
 * Update user's organization (STAFF only)
 */
router.patch('/:userId/organization', async (req, res) => {
  try {
    const { userId } = req.params;
    const { organizationId } = req.body;

    if (!organizationId) {
      return res.status(400).json({ error: 'Organization ID is required' });
    }

    const user = await userService.findById(userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const { pool } = await import('../../db/index.js');
    const result = await pool.query(
      'UPDATE users SET organization_id = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
      [organizationId, userId]
    );

    res.json({
      user: {
        id: result.rows[0].id,
        email: result.rows[0].email,
        name: result.rows[0].name,
        role: result.rows[0].role,
        organizationId: result.rows[0].organization_id,
      },
    });
  } catch (error) {
    const user = (req as unknown as Request & { user: User }).user;
    logger.error(
      'Update user organization error',
      {
        userId: user?.id,
        targetUserId: req.params.userId,
        path: req.path,
        method: req.method,
      },
      error as Error
    );
    res.status(500).json({ error: 'Failed to update user organization' });
  }
});

export default router;
