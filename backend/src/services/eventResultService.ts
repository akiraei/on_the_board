import { pool } from '../db/index.js';
import type { EventResult, EventResultData } from '@ontheboard/types/models';
import { EventResultStatus } from '@ontheboard/types/constants';

interface CreateResultInput {
  onboardingInstanceId: string;
  eventId: string;
  status?: EventResultStatus;
  completedAt?: string;
  resultData?: EventResultData;
  reminderSentAt?: string;
  organizationId: string;
}

interface UpdateResultInput {
  status?: EventResultStatus;
  completedAt?: string;
  resultData?: EventResultData;
  reminderSentAt?: string;
}

export async function createResult(
  input: CreateResultInput
): Promise<EventResult> {
  const {
    onboardingInstanceId,
    eventId,
    status = EventResultStatus.PENDING,
    completedAt,
    resultData,
    reminderSentAt,
    organizationId,
  } = input;

  const result = await pool.query(
    `INSERT INTO event_results (
      onboarding_instance_id, event_id, status, completed_at, result_data, reminder_sent_at, organization_id
    ) VALUES ($1, $2, $3, $4, $5, $6, $7)
    RETURNING *`,
    [
      onboardingInstanceId,
      eventId,
      status,
      completedAt || null,
      resultData ? JSON.stringify(resultData) : null,
      reminderSentAt || null,
      organizationId,
    ]
  );

  return rowToResult(result.rows[0]);
}

export async function findById(id: string): Promise<EventResult | null> {
  const result = await pool.query('SELECT * FROM event_results WHERE id = $1', [
    id,
  ]);

  if (result.rows.length === 0) {
    return null;
  }

  return rowToResult(result.rows[0]);
}

export async function getResultsByInstance(
  instanceId: string
): Promise<EventResult[]> {
  const result = await pool.query(
    `SELECT * FROM event_results
     WHERE onboarding_instance_id = $1
     ORDER BY created_at ASC`,
    [instanceId]
  );

  return result.rows.map(rowToResult);
}

export async function getResultByInstanceAndEvent(
  instanceId: string,
  eventId: string
): Promise<EventResult | null> {
  const result = await pool.query(
    `SELECT * FROM event_results
     WHERE onboarding_instance_id = $1 AND event_id = $2`,
    [instanceId, eventId]
  );

  if (result.rows.length === 0) {
    return null;
  }

  return rowToResult(result.rows[0]);
}

export async function getPendingResults(): Promise<EventResult[]> {
  const result = await pool.query(
    `SELECT * FROM event_results
     WHERE status = $1
     ORDER BY created_at ASC`,
    [EventResultStatus.PENDING]
  );

  return result.rows.map(rowToResult);
}

export async function getResultsNeedingReminder(): Promise<EventResult[]> {
  const result = await pool.query(
    `SELECT * FROM event_results
     WHERE status = $1 AND reminder_sent_at IS NULL
     ORDER BY created_at ASC`,
    [EventResultStatus.PENDING]
  );

  return result.rows.map(rowToResult);
}

export async function updateResult(
  id: string,
  input: UpdateResultInput
): Promise<EventResult | null> {
  const fields: string[] = [];
  const values: any[] = [];
  let paramCount = 1;

  if (input.status !== undefined) {
    fields.push(`status = $${paramCount++}`);
    values.push(input.status);
  }
  if (input.completedAt !== undefined) {
    fields.push(`completed_at = $${paramCount++}`);
    values.push(input.completedAt);
  }
  if (input.resultData !== undefined) {
    fields.push(`result_data = $${paramCount++}`);
    values.push(JSON.stringify(input.resultData));
  }
  if (input.reminderSentAt !== undefined) {
    fields.push(`reminder_sent_at = $${paramCount++}`);
    values.push(input.reminderSentAt);
  }

  if (fields.length === 0) {
    return findById(id);
  }

  fields.push(`updated_at = NOW()`);
  values.push(id);

  const result = await pool.query(
    `UPDATE event_results
     SET ${fields.join(', ')}
     WHERE id = $${paramCount}
     RETURNING *`,
    values
  );

  if (result.rows.length === 0) {
    return null;
  }

  return rowToResult(result.rows[0]);
}

export interface CompletionStats {
  total: number;
  completed: number;
  pending: number;
  completionRate: number;
}

export async function getCompletionStats(
  instanceId: string
): Promise<CompletionStats> {
  const result = await pool.query(
    `SELECT
       COUNT(*) as total,
       COUNT(CASE WHEN status = $2 THEN 1 END) as completed,
       COUNT(CASE WHEN status = $3 THEN 1 END) as pending
     FROM event_results
     WHERE onboarding_instance_id = $1`,
    [instanceId, EventResultStatus.COMPLETED, EventResultStatus.PENDING]
  );

  const row = result.rows[0];
  const total = parseInt(row.total, 10);
  const completed = parseInt(row.completed, 10);
  const pending = parseInt(row.pending, 10);
  const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

  return {
    total,
    completed,
    pending,
    completionRate,
  };
}

/**
 * Get event results scheduled within a date range
 */
export async function getEventResultsByDateRange(
  startDate: Date,
  endDate: Date,
  status?: EventResultStatus
): Promise<EventResult[]> {
  let query = `
    SELECT er.*, 
           oi.user_id, oi.schedule_id,
           e.title as event_title, e.type as event_type
    FROM event_results er
    JOIN onboarding_instances oi ON er.onboarding_instance_id = oi.id
    JOIN events e ON er.event_id = e.id
    WHERE er.scheduled_date >= $1 AND er.scheduled_date < $2
  `;

  const params: any[] = [startDate.toISOString(), endDate.toISOString()];

  if (status) {
    query += ` AND er.status = $3`;
    params.push(status);
  }

  query += ` ORDER BY er.scheduled_date ASC`;

  const result = await pool.query(query, params);

  return result.rows.map((row) => ({
    ...rowToResult(row),
    onboarding_instance: {
      user_id: row.user_id,
      schedule_id: row.schedule_id,
    },
    event: {
      title: row.event_title,
      type: row.event_type,
    },
  })) as any[];
}

/**
 * Get overdue event results (scheduled before today and still pending)
 */
export async function getOverdueEventResults(): Promise<EventResult[]> {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const query = `
    SELECT er.*, 
           oi.user_id, oi.schedule_id,
           e.title as event_title, e.type as event_type
    FROM event_results er
    JOIN onboarding_instances oi ON er.onboarding_instance_id = oi.id
    JOIN events e ON er.event_id = e.id
    WHERE er.scheduled_date < $1
      AND er.status = $2
    ORDER BY er.scheduled_date ASC
  `;

  const result = await pool.query(query, [
    today.toISOString(),
    EventResultStatus.PENDING,
  ]);

  return result.rows.map((row) => ({
    ...rowToResult(row),
    onboarding_instance: {
      user_id: row.user_id,
      schedule_id: row.schedule_id,
    },
    event: {
      title: row.event_title,
      type: row.event_type,
    },
  })) as any[];
}

function rowToResult(row: any): EventResult {
  return {
    id: row.id,
    organization_id: row.organization_id,
    onboarding_instance_id: row.onboarding_instance_id,
    event_id: row.event_id,
    status: row.status as EventResultStatus,
    completed_at: row.completed_at,
    result_data: row.result_data,
    reminder_sent_at: row.reminder_sent_at,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}
