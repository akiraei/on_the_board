// models.ts - Database entity types

import {
  UserRole,
  EventType,
  QuestionType,
  OnboardingStatus,
  EventResultStatus,
  NotificationType,
  NotificationStatus,
  InvitationStatus,
} from './constants';

// Base timestamps
export interface Timestamps {
  created_at: string; // ISO 8601
  updated_at: string;
  deleted_at?: string | null;
}

// Organization (Client Company)
export interface Organization extends Timestamps {
  id: string;
  name: string;
  slug: string; // Unique identifier for URL
  description?: string | null;
  logo_url?: string | null;
  contract_start_date?: string | null;
  contract_end_date?: string | null;
  is_active: boolean;
  settings?: OrganizationSettings | null; // JSONB
}

export interface OrganizationSettings {
  slack_workspace_id?: string;
  slack_bot_token?: string;
  branding?: {
    primary_color?: string;
    logo_url?: string;
  };
  features?: {
    slack_integration?: boolean;
    custom_branding?: boolean;
  };
}

// User
export interface User extends Timestamps {
  id: string;
  organization_id: string | null; // null for STAFF
  email: string;
  name: string;
  avatar_url?: string | null;
  google_id: string;
  role: UserRole;
  slack_user_id?: string | null;
  slack_access_token?: string | null;
}

// User Invitation
export interface UserInvitation {
  email: string;
  organization_id: string | null; // null for STAFF invitation
  role: UserRole;
  status: InvitationStatus;
  invited_by?: string | null; // user_id
  invited_at: string;
  expires_at?: string | null;
  joined_at?: string | null;
  notes?: string | null;
}

// Schedule
export interface Schedule extends Timestamps {
  id: string;
  organization_id: string;
  name: string;
  description?: string | null;
  is_active: boolean;
  created_by: string; // user_id
}

// Question
export interface Question extends Timestamps {
  id: string;
  organization_id: string;
  question_text: string;
  question_type: QuestionType;
  choices?: string[] | null; // JSONB
  correct_answer: string;
  points: number;
  order_index: number;
}

// Event metadata types
export interface QuizMetadata {
  question_ids: string[];
}

export interface MeetingMetadata {
  agenda?: string;
  attendees?: string[];
}

export interface TaskMetadata {
  instructions?: string;
  submission_required?: boolean;
}

export type EventMetadata = QuizMetadata | MeetingMetadata | TaskMetadata;

// Event
export interface Event extends Timestamps {
  id: string;
  organization_id: string;
  schedule_id: string;
  title: string;
  description?: string | null;
  type: EventType;
  days_offset: number;
  time_of_day?: string | null; // HH:MM format
  duration_minutes?: number | null;
  metadata?: EventMetadata | null; // JSONB
  send_reminder: boolean;
  reminder_hours_before: number;
  order_index: number;
}

// Onboarding instance
export interface OnboardingInstance extends Timestamps {
  id: string;
  organization_id: string;
  schedule_id: string;
  user_id: string;
  start_date: string; // YYYY-MM-DD
  status: OnboardingStatus;
  progress_percentage: number;
  completed_at?: string | null;
}

// Event result data types
export interface QuizResultData {
  score: number;
  total: number;
  responses: Record<string, string>; // question_id -> answer
}

export interface MeetingResultData {
  notes?: string;
  attended: boolean;
}

export interface TaskResultData {
  submission?: string;
  submission_url?: string;
}

export type EventResultData =
  | QuizResultData
  | MeetingResultData
  | TaskResultData;

// Event result
export interface EventResult {
  id: string;
  organization_id: string;
  onboarding_instance_id: string;
  event_id: string;
  status: EventResultStatus;
  completed_at?: string | null;
  result_data?: EventResultData | null; // JSONB
  reminder_sent_at?: string | null;
  created_at: string;
  updated_at: string;
}

// Slack notification
export interface SlackNotification {
  id: string;
  organization_id: string;
  user_id: string;
  event_result_id?: string | null;
  notification_type: NotificationType;
  message_text: string;
  status: NotificationStatus;
  sent_at?: string | null;
  slack_message_ts?: string | null;
  slack_channel_id?: string | null;
  error_message?: string | null;
  created_at: string;
  updated_at: string;
}
