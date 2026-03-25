import { Router, Request } from 'express';
import passport from 'passport';
import type { User } from '@ontheboard/types/models';
import { generateToken } from '../utils/jwt';
import { config } from '../config/index';
import { authenticate } from '../middleware/auth';
import logger from '../utils/logger.js';

const router = Router();

/**
 * GET /api/auth/google
 * Initiate Google OAuth flow
 */
router.get(
  '/google',
  passport.authenticate('google', {
    scope: ['profile', 'email'],
    session: false,
  })
);

/**
 * GET /api/auth/google/callback
 * Google OAuth callback
 */
router.get(
  '/google/callback',
  passport.authenticate('google', {
    session: false,
    failureRedirect: `${config.frontendUrl}/login?error=auth_failed`,
  }),
  (req, res, next) => {
    // Handle Passport errors
    if (req.authInfo && (req.authInfo as any).error) {
      const error = (req.authInfo as any).error;
      if (error.message === 'NOT_INVITED') {
        return res.redirect(
          `${config.frontendUrl}/login?error=not_invited&message=${encodeURIComponent(
            'This email has not been invited. Please contact an administrator.'
          )}`
        );
      }
      if (error.message === 'INVITATION_EXPIRED') {
        return res.redirect(
          `${config.frontendUrl}/login?error=invitation_expired&message=${encodeURIComponent(
            'Your invitation has expired. Please request a new invitation.'
          )}`
        );
      }
    }
    next();
  },
  (req, res) => {
    try {
      const user = req.user as User;

      if (!user) {
        return res.redirect(`${config.frontendUrl}/login?error=no_user`);
      }

      // Generate JWT token
      const token = generateToken({
        userId: user.id,
        email: user.email,
        role: user.role,
      });

      // Redirect to frontend with token
      // Frontend will extract token from URL and store it
      res.redirect(`${config.frontendUrl}/auth/callback?token=${token}`);
    } catch (error) {
      logger.error('Auth callback error', {}, error as Error);
      res.redirect(`${config.frontendUrl}/login?error=server_error`);
    }
  }
);

/**
 * POST /api/auth/logout
 * Logout (client should delete token)
 */
router.post('/logout', (req, res) => {
  // Since we use JWT (stateless), logout is handled client-side
  // Server just confirms the action
  res.json({ success: true, message: 'Logged out successfully' });
});

/**
 * GET /api/auth/me
 * Get current user info (requires authentication)
 */
router.get('/me', authenticate, async (req, res) => {
  const user = (req as Request & { user?: User }).user;
  try {
    if (!user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    // Return user info without sensitive data
    const { id, email, name, avatar_url, role, created_at } = user;
    res.json({
      id,
      email,
      name,
      avatarUrl: avatar_url,
      role,
      createdAt: created_at,
    });
  } catch (error) {
    logger.error(
      'Get current user error',
      { userId: user?.id },
      error as Error
    );
    res.status(500).json({ error: 'Failed to get user info' });
  }
});

/**
 * POST /api/auth/dev-login
 * Local development-only login endpoint (bypasses Google OAuth)
 *
 * ONLY available when NODE_ENV=local
 * Allows testing without Google OAuth setup
 *
 * Request body:
 * {
 *   "email": "user@example.com",
 *   "role": "MANAGER" | "USER" | "STAFF"  // optional, defaults to USER
 * }
 */
router.post('/dev-login', async (req, res) => {
  try {
    // Only allow in local environment
    if (!config.isLocal) {
      return res.status(404).json({ error: 'Not found' });
    }

    const { email, role = 'USER' } = req.body;

    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    // Check if user exists
    let user = await userService.findByEmail(email);

    if (!user) {
      // Create dev user on the fly
      user = await userService.createUser({
        googleId: `dev-${email}`,
        email,
        name: email.split('@')[0],
        avatarUrl: `https://ui-avatars.com/api/?name=${email.split('@')[0]}`,
        role,
      });

      logger.info('Created dev user', { email, role });
    }

    // Generate JWT token
    const token = generateToken({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    res.json({
      success: true,
      data: {
        token,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          avatarUrl: user.avatar_url,
          role: user.role,
        },
      },
    });
  } catch (error) {
    logger.error('Dev login error', {}, error as Error);
    res.status(500).json({ error: 'Failed to login' });
  }
});

export default router;
