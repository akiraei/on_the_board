// api.ts - API request/response types

import {
  User,
  Organization,
  OrganizationSettings,
  Schedule,
  Question,
  Event,
  OnboardingInstance,
  EventResult,
  EventMetadata,
  EventResultData,
  UserInvitation,
} from './models';
import { UserRole, EventType, OnboardingStatus } from './constants';

// Common response structure
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: ApiError;
}

export interface ApiError {
  code: string;
  message: string;
}

// Pagination
export interface PaginationParams {
  page?: number;
  limit?: number;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

// Auth
export interface LoginRequest {
  google_token: string;
}

export interface LoginResponse {
  user: User;
  organization?: Organization | null; // null for STAFF
  token: string; // JWT
}

// Organizations (STAFF only)
export interface CreateOrganizationRequest {
  name: string;
  slug: string;
  description?: string;
  logo_url?: string;
  contract_start_date?: string;
  contract_end_date?: string;
  settings?: OrganizationSettings;
}

export interface UpdateOrganizationRequest extends Partial<CreateOrganizationRequest> {
  is_active?: boolean;
}

export interface OrganizationListResponse {
  organizations: Organization[];
  total: number;
}

// Users
export interface UpdateUserRequest {
  name?: string;
  role?: UserRole;
  slack_user_id?: string;
}

// Invitations
export interface CreateInvitationRequest {
  email: string;
  organization_id?: string; // Required for MANAGER/USER, null/omitted for STAFF
  role?: UserRole; // default: USER
  expires_at?: string; // ISO 8601
  notes?: string;
}

export interface UpdateInvitationRequest {
  role?: UserRole;
  expires_at?: string;
  notes?: string;
}

export interface InvitationListResponse {
  invitations: UserInvitation[];
  pending_count: number;
  accepted_count: number;
  expired_count: number;
}

// Schedules
export interface CreateScheduleRequest {
  name: string;
  description?: string;
}

export interface UpdateScheduleRequest {
  name?: string;
  description?: string;
  is_active?: boolean;
}

// Questions
export interface CreateQuestionRequest {
  question_text: string;
  question_type: string;
  choices?: string[];
  correct_answer: string;
  points?: number;
}

export interface UpdateQuestionRequest extends Partial<CreateQuestionRequest> {}

// Events
export interface CreateEventRequest {
  schedule_id: string;
  title: string;
  description?: string;
  type: EventType;
  days_offset: number;
  time_of_day?: string;
  duration_minutes?: number;
  metadata?: EventMetadata;
  send_reminder?: boolean;
  reminder_hours_before?: number;
  order_index?: number;
}

export interface UpdateEventRequest extends Partial<CreateEventRequest> {}

// Onboarding instances
export interface CreateOnboardingInstanceRequest {
  schedule_id: string;
  user_id: string;
  start_date: string; // YYYY-MM-DD
}

export interface UpdateOnboardingInstanceRequest {
  status?: OnboardingStatus;
  progress_percentage?: number;
}

// Event results
export interface CompleteEventRequest {
  event_id: string;
  result_data?: EventResultData;
}

// Dashboard
export interface DashboardStatsResponse {
  total_users: number;
  active_onboardings: number;
  completed_today: number;
  overdue_events: number;
}

export interface UserProgressResponse {
  user: User;
  onboarding: OnboardingInstance;
  total_events: number;
  completed_events: number;
  pending_events: EventResult[];
  overdue_events: EventResult[];
}

// Today's events for user
export interface TodayEventsResponse {
  date: string;
  events: Array<{
    event: Event;
    result: EventResult;
  }>;
}
