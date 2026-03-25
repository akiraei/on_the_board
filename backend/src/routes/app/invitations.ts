import { Router, Request } from 'express';
import { requireRole } from '../../middleware/requireRole';
import { UserRole } from '@ontheboard/types/constants';
import type { User } from '@ontheboard/types/models';
import * as userService from '../../services/userService';
import logger from '../../utils/logger.js';

const router = Router();

/**
 * GET /api/app/invitations
 * Get invitations in the same organization (MANAGER only)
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

    const includeJoined = req.query.includeJoined === 'true';

    // Get invitations filtered by organization
    const { pool } = await import('../../db/index.js');
    let query = `
      SELECT email, role, organization_id, status, invited_by, invited_at, expires_at, joined_at, notes
      FROM user_invitations
      WHERE organization_id = $1
    `;

    if (!includeJoined) {
      query += ` AND status = 'pending'`;
    }

    query += ` ORDER BY invited_at DESC`;

    const result = await pool.query(query, [organizationId]);

    res.json({
      invitations: result.rows.map((inv) => ({
        email: inv.email,
        role: inv.role,
        status: inv.status,
        invitedBy: inv.invited_by,
        invitedAt: inv.invited_at,
        expiresAt: inv.expires_at,
        joinedAt: inv.joined_at,
        notes: inv.notes,
      })),
    });
  } catch (error) {
    const user = (req as Request & { user: User }).user;
    logger.error(
      'Get invitations error',
      {
        organizationId: user?.organization_id ?? undefined,
        userId: user?.id,
        path: req.path,
        method: req.method,
      },
      error as Error
    );
    res.status(500).json({ error: 'Failed to get invitations' });
  }
});

/**
 * POST /api/app/invitations
 * Create new invitation (MANAGER only)
 */
router.post('/', requireRole([UserRole.MANAGER]), async (req, res) => {
  try {
    const { email, role, expiresAt, notes } = req.body;
    const user = (req as Request & { user: User }).user;
    const organizationId = user.organization_id;

    if (!organizationId) {
      return res
        .status(403)
        .json({ error: 'User does not belong to an organization' });
    }

    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ error: 'Invalid email format' });
    }

    // Check if already invited
    const existing = await userService.findInvitationByEmail(email);
    if (existing) {
      return res.status(409).json({ error: 'Email already invited' });
    }

    // Check if user already exists
    const existingUser = await userService.findByEmail(email);
    if (existingUser) {
      return res.status(409).json({ error: 'User already exists' });
    }

    // Create invitation with organization_id
    const invitation = await userService.createInvitation({
      email,
      role: role || UserRole.USER,
      organizationId,
      invitedBy: user.id,
      expiresAt: expiresAt ? new Date(expiresAt) : undefined,
      notes,
    });

    res.status(201).json({
      invitation: {
        email: invitation.email,
        role: invitation.role,
        status: invitation.status,
        invitedBy: invitation.invited_by,
        invitedAt: invitation.invited_at,
        expiresAt: invitation.expires_at,
        notes: invitation.notes,
      },
    });
  } catch (error) {
    const user = (req as Request & { user: User }).user;
    logger.error(
      'Create invitation error',
      {
        organizationId: user?.organization_id ?? undefined,
        userId: user?.id,
        path: req.path,
        method: req.method,
      },
      error as Error
    );
    res.status(500).json({ error: 'Failed to create invitation' });
  }
});

/**
 * DELETE /api/app/invitations/:email
 * Delete invitation (MANAGER only)
 */
router.delete('/:email', requireRole([UserRole.MANAGER]), async (req, res) => {
  try {
    const { email } = req.params;
    const user = (req as Request & { user: User }).user;
    const organizationId = user.organization_id;

    if (!organizationId) {
      return res
        .status(403)
        .json({ error: 'User does not belong to an organization' });
    }

    // Make sure invitation belongs to the same organization
    const { pool } = await import('../../db/index.js');
    const checkResult = await pool.query(
      'SELECT email FROM user_invitations WHERE email = $1 AND organization_id = $2',
      [email, organizationId]
    );

    if (checkResult.rows.length === 0) {
      return res.status(404).json({ error: 'Invitation not found' });
    }

    const deleted = await userService.deleteInvitation(email);

    if (!deleted) {
      return res.status(404).json({ error: 'Invitation not found' });
    }

    res.json({ success: true, message: 'Invitation deleted' });
  } catch (error) {
    const user = (req as Request & { user: User }).user;
    logger.error(
      'Delete invitation error',
      {
        organizationId: user?.organization_id ?? undefined,
        userId: user?.id,
        email: req.params.email,
        path: req.path,
        method: req.method,
      },
      error as Error
    );
    res.status(500).json({ error: 'Failed to delete invitation' });
  }
});

export default router;
