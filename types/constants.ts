// constants.ts - Enums and constant values

// User roles
export enum UserRole {
  STAFF = 'STAFF', // Service operator (backoffice, all organizations)
  MANAGER = 'MANAGER', // Client company admin (organization onboarding)
  USER = 'USER', // New hire (onboarding participant)
}

// Event types
export enum EventType {
  QUIZ = 'QUIZ',
  MEETING = 'MEETING',
  TASK = 'TASK',
}

// Question types
export enum QuestionType {
  MULTIPLE_CHOICE = 'MULTIPLE_CHOICE',
  TRUE_FALSE = 'TRUE_FALSE',
  SHORT_ANSWER = 'SHORT_ANSWER',
}

// Onboarding instance status
export enum OnboardingStatus {
  ACTIVE = 'ACTIVE',
  COMPLETED = 'COMPLETED',
  PAUSED = 'PAUSED',
  CANCELLED = 'CANCELLED',
}

// Event result status
export enum EventResultStatus {
  PENDING = 'PENDING',
  COMPLETED = 'COMPLETED',
  SKIPPED = 'SKIPPED',
  FAILED = 'FAILED',
}

// Slack notification types
export enum NotificationType {
  EVENT_REMINDER = 'EVENT_REMINDER',
  DAILY_SUMMARY = 'DAILY_SUMMARY',
  OVERDUE_ALERT = 'OVERDUE_ALERT',
}

// Slack notification status
export enum NotificationStatus {
  PENDING = 'PENDING',
  SENT = 'SENT',
  FAILED = 'FAILED',
}

// Invitation status
export enum InvitationStatus {
  PENDING = 'PENDING',
  ACCEPTED = 'ACCEPTED',
  EXPIRED = 'EXPIRED',
}
