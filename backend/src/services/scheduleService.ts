import { pool } from '../db/index.js';
import type { Schedule } from '@ontheboard/types/models';

export interface CreateScheduleData {
  name: string;
  description?: string;
  isActive?: boolean;
  organizationId: string;
  createdBy: string;
}

export interface UpdateScheduleData {
  name?: string;
  description?: string;
  isActive?: boolean;
}

export interface GetSchedulesOptions {
  organizationId?: string;
  includeInactive?: boolean;
  limit?: number;
  offset?: number;
}

/**
 * Create a new schedule
 */
export async function createSchedule(
  data: CreateScheduleData
): Promise<Schedule> {
  if (!data.name || data.name.trim() === '') {
    throw new Error('Schedule name is required');
  }

  const result = await pool.query<Schedule>(
    `INSERT INTO schedules (name, description, is_active, organization_id, created_by)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [
      data.name.trim(),
      data.description || null,
      data.isActive !== undefined ? data.isActive : true,
      data.organizationId,
      data.createdBy,
    ]
  );

  return result.rows[0];
}

/**
 * Find schedule by ID
 */
export async function findById(id: string): Promise<Schedule | null> {
  const result = await pool.query<Schedule>(
    `SELECT * FROM schedules
     WHERE id = $1 AND deleted_at IS NULL`,
    [id]
  );

  return result.rows[0] || null;
}

/**
 * Get all schedules
 */
export async function getAllSchedules(
  options: GetSchedulesOptions = {}
): Promise<{ schedules: Schedule[]; total: number }> {
  const { organizationId, includeInactive = false, limit, offset } = options;

  let baseQuery = `FROM schedules WHERE deleted_at IS NULL`;
  const params: any[] = [];

  if (organizationId) {
    params.push(organizationId);
    baseQuery += ` AND organization_id = $${params.length}`;
  }

  if (!includeInactive) {
    baseQuery += ` AND is_active = true`;
  }

  // Get total count
  const countResult = await pool.query<{ count: string }>(
    `SELECT COUNT(*) ${baseQuery}`,
    params
  );
  const total = parseInt(countResult.rows[0].count);

  // Get paginated results
  let query = `SELECT * ${baseQuery} ORDER BY created_at DESC`;

  if (limit !== undefined) {
    params.push(limit);
    query += ` LIMIT $${params.length}`;
  }

  if (offset !== undefined) {
    params.push(offset);
    query += ` OFFSET $${params.length}`;
  }

  const result = await pool.query<Schedule>(query, params);
  return { schedules: result.rows, total };
}

/**
 * Update schedule
 */
export async function updateSchedule(
  id: string,
  data: UpdateScheduleData
): Promise<Schedule | null> {
  const updates: string[] = [];
  const values: any[] = [];
  let paramIndex = 1;

  if (data.name !== undefined) {
    if (data.name.trim() === '') {
      throw new Error('Schedule name cannot be empty');
    }
    updates.push(`name = $${paramIndex++}`);
    values.push(data.name.trim());
  }

  if (data.description !== undefined) {
    updates.push(`description = $${paramIndex++}`);
    values.push(data.description || null);
  }

  if (data.isActive !== undefined) {
    updates.push(`is_active = $${paramIndex++}`);
    values.push(data.isActive);
  }

  if (updates.length === 0) {
    return findById(id);
  }

  updates.push(`updated_at = NOW()`);
  values.push(id);

  const result = await pool.query<Schedule>(
    `UPDATE schedules
     SET ${updates.join(', ')}
     WHERE id = $${paramIndex} AND deleted_at IS NULL
     RETURNING *`,
    values
  );

  return result.rows[0] || null;
}

/**
 * Soft delete schedule
 */
export async function deleteSchedule(id: string): Promise<boolean> {
  const result = await pool.query(
    `UPDATE schedules
     SET deleted_at = NOW()
     WHERE id = $1 AND deleted_at IS NULL`,
    [id]
  );

  return result.rowCount !== null && result.rowCount > 0;
}

/**
 * Get schedules created by specific user
 */
export async function getSchedulesByCreator(
  creatorId: string
): Promise<Schedule[]> {
  const result = await pool.query<Schedule>(
    `SELECT * FROM schedules
     WHERE created_by = $1 AND deleted_at IS NULL
     ORDER BY created_at DESC`,
    [creatorId]
  );

  return result.rows;
}
