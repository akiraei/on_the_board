import { Router, RequestHandler } from 'express';
import { authenticate, requireStaff } from '../../middleware/auth';
import organizationsRoutes from './organizations';
import usersRoutes from './users';
import invitationsRoutes from './invitations';

const router = Router();

// All backoffice routes require authentication and STAFF role
router.use(authenticate);
router.use(requireStaff as RequestHandler);

router.use('/organizations', organizationsRoutes);
router.use('/users', usersRoutes);
router.use('/invitations', invitationsRoutes);

export default router;
