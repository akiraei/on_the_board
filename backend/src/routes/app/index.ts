import { Router, RequestHandler } from 'express';
import { authenticate, organizationFilter } from '../../middleware/auth';
import usersRoutes from './users';
import invitationsRoutes from './invitations';
import schedulesRoutes from './schedules';
import questionsRoutes from './questions';
import onboardingInstancesRoutes from './onboarding-instances';
import eventResultsRoutes from './event-results';
import dashboardRoutes from './dashboard';
import eventsRoutes from './events';
import quizzesRoutes from './quizzes';
import meetingsRoutes from './meetings';
import permissionsRoutes from './permissions';
import slackRoutes from './slack';

const router = Router();

// All app routes require authentication
router.use(authenticate);

// Apply organization filter to automatically inject organization_id
router.use(organizationFilter as RequestHandler);

router.use('/users', usersRoutes);
router.use('/invitations', invitationsRoutes);
router.use('/schedules', schedulesRoutes);
router.use('/questions', questionsRoutes);
router.use('/onboarding-instances', onboardingInstancesRoutes);
router.use('/event-results', eventResultsRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/events', eventsRoutes);
router.use('/quizzes', quizzesRoutes);
router.use('/meetings', meetingsRoutes);
router.use('/permissions', permissionsRoutes);
router.use('/slack', slackRoutes);

export default router;
