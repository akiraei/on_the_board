import { Router, Request, Response } from 'express';
import { requireRole } from '../../middleware/requireRole';
import { UserRole } from '@ontheboard/types/constants';
import type { AuthRequest } from '../../middleware/auth';
import * as userService from '../../services/userService';
import logger from '../../utils/logger.js';

const router = Router();

/**
 * POST /api/app/permissions/users/:userId/promote-to-manager
 * Promote a user to MANAGER role (MANAGER only)
 */
router.post(
  '/users/:userId/promote-to-manager',
  requireRole([UserRole.MANAGER]),
  async (req: Request, res: Response) => {
    try {
      const { userId } = req.params;
      const organizationId = (req as AuthRequest).organizationId!;
      const currentUserId = (req as AuthRequest).user!.id;

      // Cannot promote yourself
      if (userId === currentUserId) {
        return res.status(400).json({ error: 'Cannot modify your own role' });
      }

      // Get target user
      const targetUser = await userService.findById(userId);
      if (!targetUser) {
        return res.status(404).json({ error: 'User not found' });
      }

      // Verify user is in same organization
      if (targetUser.organization_id !== organizationId) {
        return res
          .status(403)
          .json({ error: 'User is not in your organization' });
      }

      // Check if already MANAGER
      if (targetUser.role === UserRole.MANAGER) {
        return res.status(400).json({ error: 'User is already a manager' });
      }

      // Promote to MANAGER
      const updatedUser = await userService.updateUser(userId, {
        role: UserRole.MANAGER,
      });

      logger.info('User promoted to MANAGER', {
        organizationId,
        targetUserId: userId,
        promotedBy: currentUserId,
      });

      res.json({
        userId: updatedUser?.id,
        email: updatedUser?.email,
        role: updatedUser?.role,
        message: 'User promoted to MANAGER successfully',
      });
    } catch (error) {
      const organizationId = (req as AuthRequest).organizationId!;
      const userId = (req as AuthRequest).user?.id;
      logger.error(
        'Promote to manager error',
        {
          organizationId,
          userId,
          targetUserId: req.params.userId,
          path: req.path,
          method: req.method,
        },
        error as Error
      );
      res.status(500).json({ error: 'Failed to promote user' });
    }
  }
);

/**
 * DELETE /api/app/permissions/users/:userId/manager-role
 * Revoke MANAGER role (demote to USER) (MANAGER only)
 */
router.delete(
  '/users/:userId/manager-role',
  requireRole([UserRole.MANAGER]),
  async (req: Request, res: Response) => {
    try {
      const { userId } = req.params;
      const organizationId = (req as AuthRequest).organizationId!;
      const currentUserId = (req as AuthRequest).user!.id;

      // Cannot demote yourself
      if (userId === currentUserId) {
        return res.status(400).json({ error: 'Cannot modify your own role' });
      }

      // Get target user
      const targetUser = await userService.findById(userId);
      if (!targetUser) {
        return res.status(404).json({ error: 'User not found' });
      }

      // Verify user is in same organization
      if (targetUser.organization_id !== organizationId) {
        return res
          .status(403)
          .json({ error: 'User is not in your organization' });
      }

      // Check if user is MANAGER
      if (targetUser.role !== UserRole.MANAGER) {
        return res.status(400).json({ error: 'User is not a manager' });
      }

      // Demote to USER
      const updatedUser = await userService.updateUser(userId, {
        role: UserRole.USER,
      });

      logger.info('User demoted from MANAGER', {
        organizationId,
        targetUserId: userId,
        demotedBy: currentUserId,
      });

      res.json({
        userId: updatedUser?.id,
        email: updatedUser?.email,
        role: updatedUser?.role,
        message: 'MANAGER role revoked successfully',
      });
    } catch (error) {
      const organizationId = (req as AuthRequest).organizationId!;
      const userId = (req as AuthRequest).user?.id;
      logger.error(
        'Revoke manager role error',
        {
          organizationId,
          userId,
          targetUserId: req.params.userId,
          path: req.path,
          method: req.method,
        },
        error as Error
      );
      res.status(500).json({ error: 'Failed to revoke manager role' });
    }
  }
);

/**
 * GET /api/app/permissions/managers
 * List all managers in the organization
 */
router.get('/managers', async (req: Request, res: Response) => {
  try {
    const organizationId = (req as AuthRequest).organizationId!;

    const managers = await userService.getUsersByOrganization(
      organizationId,
      UserRole.MANAGER
    );

    res.json({
      managers: managers.map((manager) => ({
        id: manager.id,
        email: manager.email,
        name: manager.name,
        role: manager.role,
      })),
    });
  } catch (error) {
    const organizationId = (req as AuthRequest).organizationId!;
    const userId = (req as AuthRequest).user?.id;
    logger.error(
      'List managers error',
      {
        organizationId,
        userId,
        path: req.path,
        method: req.method,
      },
      error as Error
    );
    res.status(500).json({ error: 'Failed to list managers' });
  }
});

export default router;
