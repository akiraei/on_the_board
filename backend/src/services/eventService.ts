import { pool } from '../db/index.js';
import type { Event, EventMetadata } from '@ontheboard/types/models';
import { EventType } from '@ontheboard/types/constants';

interface CreateEventInput {
  scheduleId: string;
  title: string;
  description?: string;
  type: EventType;
  daysOffset: number;
  timeOfDay?: string;
  durationMinutes?: number;
  metadata?: EventMetadata;
  sendReminder?: boolean;
  reminderHoursBefore?: number;
  orderIndex?: number;
}

interface UpdateEventInput {
  title?: string;
  description?: string;
  type?: EventType;
  daysOffset?: number;
  timeOfDay?: string;
  durationMinutes?: number;
  metadata?: EventMetadata;
  sendReminder?: boolean;
  reminderHoursBefore?: number;
  orderIndex?: number;
}

export async function createEvent(input: CreateEventInput): Promise<Event> {
  const {
    scheduleId,
    title,
    description,
    type,
    daysOffset,
    timeOfDay,
    durationMinutes,
    metadata,
    sendReminder = true,
    reminderHoursBefore = 24,
    orderIndex = 0,
  } = input;

  const result = await pool.query(
    `INSERT INTO events (
      schedule_id, title, description, type, days_offset,
      time_of_day, duration_minutes, metadata,
      send_reminder, reminder_hours_before, order_index
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
    RETURNING *`,
    [
      scheduleId,
      title,
      description || null,
      type,
      daysOffset,
      timeOfDay || null,
      durationMinutes || null,
      metadata ? JSON.stringify(metadata) : null,
      sendReminder,
      reminderHoursBefore,
      orderIndex,
    ]
  );

  return rowToEvent(result.rows[0]);
}

export async function findById(id: string): Promise<Event | null> {
  const result = await pool.query(
    'SELECT * FROM events WHERE id = $1 AND deleted_at IS NULL',
    [id]
  );

  if (result.rows.length === 0) {
    return null;
  }

  return rowToEvent(result.rows[0]);
}

export async function getEventsBySchedule(
  scheduleId: string
): Promise<Event[]> {
  const result = await pool.query(
    `SELECT * FROM events
     WHERE schedule_id = $1 AND deleted_at IS NULL
     ORDER BY days_offset ASC, order_index ASC`,
    [scheduleId]
  );

  return result.rows.map(rowToEvent);
}

export async function getEventsByType(
  scheduleId: string,
  type: EventType
): Promise<Event[]> {
  const result = await pool.query(
    `SELECT * FROM events
     WHERE schedule_id = $1 AND type = $2 AND deleted_at IS NULL
     ORDER BY days_offset ASC, order_index ASC`,
    [scheduleId, type]
  );

  return result.rows.map(rowToEvent);
}

export async function updateEvent(
  id: string,
  input: UpdateEventInput
): Promise<Event | null> {
  const fields: string[] = [];
  const values: any[] = [];
  let paramCount = 1;

  if (input.title !== undefined) {
    fields.push(`title = $${paramCount++}`);
    values.push(input.title);
  }
  if (input.description !== undefined) {
    fields.push(`description = $${paramCount++}`);
    values.push(input.description);
  }
  if (input.daysOffset !== undefined) {
    fields.push(`days_offset = $${paramCount++}`);
    values.push(input.daysOffset);
  }
  if (input.timeOfDay !== undefined) {
    fields.push(`time_of_day = $${paramCount++}`);
    values.push(input.timeOfDay);
  }
  if (input.durationMinutes !== undefined) {
    fields.push(`duration_minutes = $${paramCount++}`);
    values.push(input.durationMinutes);
  }
  if (input.metadata !== undefined) {
    fields.push(`metadata = $${paramCount++}`);
    values.push(JSON.stringify(input.metadata));
  }
  if (input.sendReminder !== undefined) {
    fields.push(`send_reminder = $${paramCount++}`);
    values.push(input.sendReminder);
  }
  if (input.reminderHoursBefore !== undefined) {
    fields.push(`reminder_hours_before = $${paramCount++}`);
    values.push(input.reminderHoursBefore);
  }
  if (input.orderIndex !== undefined) {
    fields.push(`order_index = $${paramCount++}`);
    values.push(input.orderIndex);
  }

  if (fields.length === 0) {
    return findById(id);
  }

  fields.push(`updated_at = NOW()`);
  values.push(id);

  const result = await pool.query(
    `UPDATE events
     SET ${fields.join(', ')}
     WHERE id = $${paramCount} AND deleted_at IS NULL
     RETURNING *`,
    values
  );

  if (result.rows.length === 0) {
    return null;
  }

  return rowToEvent(result.rows[0]);
}

export async function deleteEvent(id: string): Promise<boolean> {
  const result = await pool.query(
    `UPDATE events
     SET deleted_at = NOW()
     WHERE id = $1 AND deleted_at IS NULL
     RETURNING id`,
    [id]
  );

  return result.rows.length > 0;
}

function rowToEvent(row: any): Event {
  return {
    id: row.id,
    organization_id: row.organization_id,
    schedule_id: row.schedule_id,
    title: row.title,
    description: row.description,
    type: row.type as EventType,
    days_offset: row.days_offset,
    time_of_day: row.time_of_day,
    duration_minutes: row.duration_minutes,
    metadata: row.metadata,
    send_reminder: row.send_reminder,
    reminder_hours_before: row.reminder_hours_before,
    order_index: row.order_index,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}
