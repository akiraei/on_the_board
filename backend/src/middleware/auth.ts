import { Request, Response, NextFunction } from 'express';
import type { User } from '@ontheboard/types/models';
import { UserRole } from '@ontheboard/types/constants';
import { verifyToken, JwtPayload } from '../utils/jwt.js';
import * as userService from '../services/userService.js';
import logger from '../utils/logger.js';

export interface AuthRequest extends Request {
  user?: User;
  organizationId?: string;
}

/**
 * Middleware to authenticate user via JWT token
 */
export const authenticate = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'No token provided' });
      return;
    }

    const token = authHeader.substring(7); // Remove 'Bearer ' prefix

    // Verify token
    let payload: JwtPayload;
    try {
      payload = verifyToken(token);
    } catch (error: any) {
      res.status(401).json({ error: error.message || 'Invalid token' });
      return;
    }

    // Fetch full user from database
    const user = await userService.findById(payload.userId);

    if (!user) {
      res.status(401).json({ error: 'User not found' });
      return;
    }

    // Attach user to request
    (req as any).user = user;
    next();
  } catch (error) {
    logger.error(
      'Authentication error',
      {
        path: req.path,
        method: req.method,
      },
      error as Error
    );
    res.status(500).json({ error: 'Authentication failed' });
  }
};

/**
 * Middleware to require specific user roles
 */
export const requireRole = (roles: UserRole[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    if (!roles.includes(req.user.role)) {
      return res
        .status(403)
        .json({ error: 'Forbidden: Insufficient permissions' });
    }

    next();
  };
};

/**
 * Middleware to require STAFF role for backoffice routes
 */
export const requireStaff = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): void => {
  if (!req.user) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  if (req.user.role !== UserRole.STAFF) {
    res.status(403).json({ error: 'Forbidden: STAFF role required' });
    return;
  }

  next();
};

/**
 * Middleware to require MANAGER role
 */
export const requireManager = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): void => {
  if (!req.user) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  if (req.user.role !== UserRole.MANAGER) {
    res.status(403).json({ error: 'Forbidden: MANAGER role required' });
    return;
  }

  next();
};

/**
 * Middleware to automatically inject organization_id for MANAGER and USER roles
 * Must be used after authenticate middleware
 */
export const organizationFilter = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): void => {
  if (!req.user) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  // STAFF should not have organization filter applied
  if (req.user.role === UserRole.STAFF) {
    res.status(403).json({ error: 'STAFF cannot access app routes' });
    return;
  }

  // Inject organization_id from authenticated user
  if (!req.user.organization_id) {
    res.status(403).json({ error: 'User does not belong to an organization' });
    return;
  }

  req.organizationId = req.user.organization_id;
  next();
};
