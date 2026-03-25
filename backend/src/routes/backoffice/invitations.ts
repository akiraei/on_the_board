import { Router, Request } from 'express';
import { UserRole } from '@ontheboard/types/constants';
import type { User } from '@ontheboard/types/models';
import * as userService from '../../services/userService';
import logger from '../../utils/logger.js';

const router = Router();

/**
 * GET /api/backoffice/invitations
 * Get all invitations across all organizations (STAFF only)
 */
router.get('/', async (req, res) => {
  try {
    const includeJoined = req.query.includeJoined === 'true';
    const invitations = await userService.getAllInvitations(includeJoined);

    res.json({
      invitations: invitations.map((inv) => ({
        email: inv.email,
        role: inv.role,
        organizationId: inv.organization_id,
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
      { userId: user?.id, path: req.path, method: req.method },
      error as Error
    );
    res.status(500).json({ error: 'Failed to get invitations' });
  }
});

/**
 * POST /api/backoffice/invitations
 * Create new invitation (STAFF only)
 */
router.post('/', async (req, res) => {
  try {
    const { email, role, organizationId, expiresAt, notes } = req.body;

    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    if (!organizationId) {
      return res.status(400).json({ error: 'Organization ID is required' });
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

    // Create invitation
    const user = (req as Request & { user: User }).user;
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
        organizationId: invitation.organization_id,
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
      { userId: user?.id, path: req.path, method: req.method },
      error as Error
    );
    res.status(500).json({ error: 'Failed to create invitation' });
  }
});

/**
 * DELETE /api/backoffice/invitations/:email
 * Delete invitation (STAFF only)
 */
router.delete('/:email', async (req, res) => {
  try {
    const { email } = req.params;

    const deleted = await userService.deleteInvitation(email);

    if (!deleted) {
      return res.status(404).json({ error: 'Invitation not found' });
    }

    res.json({ success: true, message: 'Invitation deleted' });
  } catch (error) {
    const user = (req as unknown as Request & { user: User }).user;
    logger.error(
      'Delete invitation error',
      {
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
