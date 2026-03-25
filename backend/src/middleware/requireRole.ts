import { Request, Response, NextFunction } from 'express';
import { UserRole } from '@ontheboard/types/constants';
import type { User } from '@ontheboard/types/models';

/**
 * Middleware to require specific user role(s)
 * Must be used after authenticate middleware
 */
export function requireRole(allowedRoles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const user = (req as Request & { user?: User }).user;

    if (!user) {
      res.status(401).json({ error: 'Not authenticated' });
      return;
    }

    if (!allowedRoles.includes(user.role)) {
      res.status(403).json({ error: 'Insufficient permissions' });
      return;
    }

    next();
  };
}
