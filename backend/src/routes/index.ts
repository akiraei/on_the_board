import { Router } from 'express';
import authRoutes from './auth';
import backofficeRoutes from './backoffice/index';
import appRoutes from './app/index';

const router = Router();

// Public authentication routes
router.use('/auth', authRoutes);

// STAFF-only backoffice routes
router.use('/backoffice', backofficeRoutes);

// MANAGER/USER app routes (organization-scoped)
router.use('/app', appRoutes);

export default router;
