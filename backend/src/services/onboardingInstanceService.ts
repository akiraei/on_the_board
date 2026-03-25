import { pool } from '../db/index.js';
import type { OnboardingInstance } from '@ontheboard/types/models';
import {
  OnboardingStatus,
  EventResultStatus,
} from '@ontheboard/types/constants';
import * as eventService from './eventService.js';
import * as eventResultService from './eventResultService.js';

interface CreateInstanceInput {
  scheduleId: string;
  userId: string;
  startDate: string; // YYYY-MM-DD
  status?: OnboardingStatus;
  organizationId: string;
}

interface UpdateInstanceInput {
  status?: OnboardingStatus;
  progressPercentage?: number;
  completedAt?: string;
}

export async function createInstance(
  input: CreateInstanceInput
): Promise<OnboardingInstance> {
  const {
    scheduleId,
    userId,
    startDate,
    status = OnboardingStatus.ACTIVE,
    organizationId,
  } = input;

  const result = await pool.query(
    `INSERT INTO onboarding_instances (
      schedule_id, user_id, start_date, status, organization_id
    ) VALUES ($1, $2, $3, $4, $5)
    RETURNING *`,
    [scheduleId, userId, startDate, status, organizationId]
  );

  const instance = rowToInstance(result.rows[0]);

  // Automatically create EventResults for all events in the schedule
  try {
    await createEventTimeline(instance, startDate, organizationId);
  } catch (error) {
    console.error('Failed to create event timeline:', error);
    // Don't fail instance creation if timeline creation fails
    // Timeline can be recreated later if needed
  }

  return instance;
}

/**
 * Create EventResults timeline for an onboarding instance
 * This generates all scheduled event results based on the schedule's events
 */
async function createEventTimeline(
  instance: OnboardingInstance,
  startDate: string,
  organizationId: string
): Promise<void> {
  // Get all events for this schedule
  const events = await eventService.getEventsBySchedule(instance.schedule_id);

  if (events.length === 0) {
    return;
  }

  // Calculate scheduled date for each event and create EventResult
  const startDateObj = new Date(startDate);

  for (const event of events) {
    // Calculate scheduled date: startDate + daysOffset
    const scheduledDate = new Date(startDateObj);
    scheduledDate.setDate(scheduledDate.getDate() + event.days_offset);

    // Create EventResult with PENDING status
    await eventResultService.createResult({
      onboardingInstanceId: instance.id,
      eventId: event.id,
      status: EventResultStatus.PENDING,
      organizationId,
    });
  }
}

export async function findById(id: string): Promise<OnboardingInstance | null> {
  const result = await pool.query(
    'SELECT * FROM onboarding_instances WHERE id = $1 AND deleted_at IS NULL',
    [id]
  );

  if (result.rows.length === 0) {
    return null;
  }

  return rowToInstance(result.rows[0]);
}

export async function getInstancesByUser(
  userId: string,
  organizationId: string
): Promise<OnboardingInstance[]> {
  const result = await pool.query(
    `SELECT * FROM onboarding_instances
     WHERE user_id = $1 AND organization_id = $2 AND deleted_at IS NULL
     ORDER BY created_at DESC`,
    [userId, organizationId]
  );

  return result.rows.map(rowToInstance);
}

export async function getInstancesBySchedule(
  scheduleId: string,
  organizationId: string
): Promise<OnboardingInstance[]> {
  const result = await pool.query(
    `SELECT * FROM onboarding_instances
     WHERE schedule_id = $1 AND organization_id = $2 AND deleted_at IS NULL
     ORDER BY created_at DESC`,
    [scheduleId, organizationId]
  );

  return result.rows.map(rowToInstance);
}

export async function getActiveInstances(
  organizationId: string
): Promise<OnboardingInstance[]> {
  const result = await pool.query(
    `SELECT * FROM onboarding_instances
     WHERE status = $1 AND organization_id = $2 AND deleted_at IS NULL
     ORDER BY start_date DESC`,
    [OnboardingStatus.ACTIVE, organizationId]
  );

  return result.rows.map(rowToInstance);
}

export async function updateInstance(
  id: string,
  input: UpdateInstanceInput
): Promise<OnboardingInstance | null> {
  const fields: string[] = [];
  const values: any[] = [];
  let paramCount = 1;

  if (input.status !== undefined) {
    fields.push(`status = $${paramCount++}`);
    values.push(input.status);
  }
  if (input.progressPercentage !== undefined) {
    fields.push(`progress_percentage = $${paramCount++}`);
    values.push(input.progressPercentage);
  }
  if (input.completedAt !== undefined) {
    fields.push(`completed_at = $${paramCount++}`);
    values.push(input.completedAt);
  }

  if (fields.length === 0) {
    return findById(id);
  }

  fields.push(`updated_at = NOW()`);
  values.push(id);

  const result = await pool.query(
    `UPDATE onboarding_instances
     SET ${fields.join(', ')}
     WHERE id = $${paramCount} AND deleted_at IS NULL
     RETURNING *`,
    values
  );

  if (result.rows.length === 0) {
    return null;
  }

  return rowToInstance(result.rows[0]);
}

export async function deleteInstance(id: string): Promise<boolean> {
  const result = await pool.query(
    `UPDATE onboarding_instances
     SET deleted_at = NOW()
     WHERE id = $1 AND deleted_at IS NULL
     RETURNING id`,
    [id]
  );

  return result.rows.length > 0;
}

function rowToInstance(row: any): OnboardingInstance {
  return {
    id: row.id,
    organization_id: row.organization_id,
    schedule_id: row.schedule_id,
    user_id: row.user_id,
    start_date: row.start_date,
    status: row.status as OnboardingStatus,
    progress_percentage: row.progress_percentage,
    completed_at: row.completed_at,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}
