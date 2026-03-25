import { UserRole } from '@ontheboard/types/constants';

/**
 * Test data fixtures for consistent test data
 */

// Organizations
export const ORG_A_ID = 'org-test-a';
export const ORG_B_ID = 'org-test-b';

export const organizations = {
  orgA: {
    id: ORG_A_ID,
    name: 'Test Organization A',
    domain: 'orga.test.com',
  },
  orgB: {
    id: ORG_B_ID,
    name: 'Test Organization B',
    domain: 'orgb.test.com',
  },
};

// Users
export const users = {
  // STAFF - no organization
  staff: {
    id: 'user-staff-1',
    email: 'staff@ontheboard.com',
    name: 'Staff User',
    role: UserRole.STAFF,
    googleId: 'google-staff-1',
    organizationId: null,
  },

  // MANAGER - Organization A
  managerA: {
    id: 'user-manager-a',
    email: 'manager@orga.test.com',
    name: 'Manager A',
    role: UserRole.MANAGER,
    googleId: 'google-manager-a',
    organizationId: ORG_A_ID,
  },

  // USER - Organization A
  userA1: {
    id: 'user-a-1',
    email: 'user1@orga.test.com',
    name: 'User A1',
    role: UserRole.USER,
    googleId: 'google-user-a-1',
    organizationId: ORG_A_ID,
  },

  userA2: {
    id: 'user-a-2',
    email: 'user2@orga.test.com',
    name: 'User A2',
    role: UserRole.USER,
    googleId: 'google-user-a-2',
    organizationId: ORG_A_ID,
  },

  // MANAGER - Organization B
  managerB: {
    id: 'user-manager-b',
    email: 'manager@orgb.test.com',
    name: 'Manager B',
    role: UserRole.MANAGER,
    googleId: 'google-manager-b',
    organizationId: ORG_B_ID,
  },

  // USER - Organization B
  userB1: {
    id: 'user-b-1',
    email: 'user1@orgb.test.com',
    name: 'User B1',
    role: UserRole.USER,
    googleId: 'google-user-b-1',
    organizationId: ORG_B_ID,
  },
};

// Schedules
export const schedules = {
  scheduleA1: {
    id: 'schedule-a-1',
    name: 'Developer Onboarding A',
    organizationId: ORG_A_ID,
    createdBy: users.managerA.id,
  },
  scheduleB1: {
    id: 'schedule-b-1',
    name: 'Developer Onboarding B',
    organizationId: ORG_B_ID,
    createdBy: users.managerB.id,
  },
};

// Questions
export const questions = {
  questionA1: {
    id: 'question-a-1',
    text: 'What is your favorite programming language?',
    type: 'text' as const,
    organizationId: ORG_A_ID,
  },
  questionB1: {
    id: 'question-b-1',
    text: 'What is your experience level?',
    type: 'text' as const,
    organizationId: ORG_B_ID,
  },
};
