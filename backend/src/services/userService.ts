import { pool } from '../db/index.js';
import type { User } from '@ontheboard/types/models';
import { UserRole } from '@ontheboard/types/constants';

export interface CreateUserData {
  googleId: string;
  email: string;
  name: string;
  avatarUrl?: string;
  role?: UserRole;
  organizationId?: string;
}

export interface UpdateUserData {
  name?: string;
  avatarUrl?: string;
  slackUserId?: string;
  slackAccessToken?: string;
  slackRefreshToken?: string;
  role?: UserRole;
  organizationId?: string;
}

/**
 * Find user by Google ID
 */
export async function findByGoogleId(googleId: string): Promise<User | null> {
  const result = await pool.query<User>(
    'SELECT * FROM users WHERE google_id = $1 AND deleted_at IS NULL',
    [googleId]
  );
  return result.rows[0] || null;
}

/**
 * Find user by ID
 */
export async function findById(userId: string): Promise<User | null> {
  const result = await pool.query<User>(
    'SELECT * FROM users WHERE id = $1 AND deleted_at IS NULL',
    [userId]
  );
  return result.rows[0] || null;
}

/**
 * Find user by email
 */
export async function findByEmail(email: string): Promise<User | null> {
  const result = await pool.query<User>(
    'SELECT * FROM users WHERE email = $1 AND deleted_at IS NULL',
    [email]
  );
  return result.rows[0] || null;
}

/**
 * Create new user (from Google OAuth)
 */
export async function createUser(data: CreateUserData): Promise<User> {
  // Validate: MANAGER and USER must have organizationId
  if (
    (data.role === UserRole.MANAGER || data.role === UserRole.USER) &&
    !data.organizationId
  ) {
    throw new Error(`${data.role} role requires organizationId`);
  }

  // STAFF should not have organizationId
  if (data.role === UserRole.STAFF && data.organizationId) {
    throw new Error('STAFF role should not have organizationId');
  }

  const result = await pool.query<User>(
    `INSERT INTO users (google_id, email, name, avatar_url, role, organization_id)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [
      data.googleId,
      data.email,
      data.name,
      data.avatarUrl || null,
      data.role || UserRole.USER,
      data.organizationId || null,
    ]
  );
  return result.rows[0];
}

/**
 * Update user data
 */
export async function updateUser(
  userId: string,
  data: UpdateUserData
): Promise<User | null> {
  const fields: string[] = [];
  const values: (string | null | undefined)[] = [];
  let paramCount = 1;

  if (data.name !== undefined) {
    fields.push(`name = $${paramCount++}`);
    values.push(data.name);
  }
  if (data.avatarUrl !== undefined) {
    fields.push(`avatar_url = $${paramCount++}`);
    values.push(data.avatarUrl);
  }
  if (data.slackUserId !== undefined) {
    fields.push(`slack_user_id = $${paramCount++}`);
    values.push(data.slackUserId);
  }
  if (data.slackAccessToken !== undefined) {
    fields.push(`slack_access_token = $${paramCount++}`);
    values.push(data.slackAccessToken);
  }
  if (data.slackRefreshToken !== undefined) {
    fields.push(`slack_refresh_token = $${paramCount++}`);
    values.push(data.slackRefreshToken);
  }

  if (data.role !== undefined) {
    fields.push(`role = $${paramCount++}`);
    values.push(data.role);
  }

  if (data.organizationId !== undefined) {
    fields.push(`organization_id = $${paramCount++}`);
    values.push(data.organizationId);
  }

  if (fields.length === 0) {
    return findById(userId);
  }

  fields.push(`updated_at = NOW()`);
  values.push(userId);

  const result = await pool.query<User>(
    `UPDATE users 
     SET ${fields.join(', ')}
     WHERE id = $${paramCount} AND deleted_at IS NULL
     RETURNING *`,
    values
  );

  return result.rows[0] || null;
}

/**
 * Soft delete user
 */
export async function deleteUser(userId: string): Promise<boolean> {
  const result = await pool.query(
    'UPDATE users SET deleted_at = NOW() WHERE id = $1 AND deleted_at IS NULL',
    [userId]
  );
  return result.rowCount! > 0;
}

/**
 * Get all users (for admin)
 */
export async function getAllUsers(
  limit = 50,
  offset = 0
): Promise<{ users: User[]; total: number }> {
  // Get total count
  const countResult = await pool.query<{ count: string }>(
    `SELECT COUNT(*) FROM users WHERE deleted_at IS NULL`
  );
  const total = parseInt(countResult.rows[0].count);

  // Get paginated results
  const result = await pool.query<User>(
    `SELECT * FROM users 
     WHERE deleted_at IS NULL 
     ORDER BY created_at DESC 
     LIMIT $1 OFFSET $2`,
    [limit, offset]
  );
  return { users: result.rows, total };
}

/**
 * Get users by organization (for organization-scoped queries)
 */
export async function getUsersByOrganization(
  organizationId: string,
  role?: UserRole,
  limit = 50,
  offset = 0
): Promise<User[]> {
  let query = `SELECT * FROM users 
     WHERE organization_id = $1 AND deleted_at IS NULL`;
  const params: any[] = [organizationId];

  if (role) {
    query += ` AND role = $2`;
    params.push(role);
    query += ` ORDER BY created_at DESC LIMIT $3 OFFSET $4`;
    params.push(limit, offset);
  } else {
    query += ` ORDER BY created_at DESC LIMIT $2 OFFSET $3`;
    params.push(limit, offset);
  }

  const result = await pool.query<User>(query, params);
  return result.rows;
}

// ==================== INVITATION MANAGEMENT ====================

export interface UserInvitation {
  email: string;
  organization_id: string | null;
  role: UserRole;
  status: string;
  invited_by: string;
  invited_at: Date;
  expires_at: Date | null;
  joined_at: Date | null;
  notes: string | null;
}

export interface CreateInvitationData {
  email: string;
  role?: UserRole;
  organizationId?: string;
  invitedBy: string;
  expiresAt?: Date;
  notes?: string;
}

/**
 * Check if email is invited
 */
export async function findInvitationByEmail(
  email: string
): Promise<UserInvitation | null> {
  const result = await pool.query<UserInvitation>(
    `SELECT * FROM user_invitations 
     WHERE email = $1 
     AND status = 'PENDING'
     AND (expires_at IS NULL OR expires_at > NOW())
     AND joined_at IS NULL`,
    [email]
  );
  return result.rows[0] || null;
}

/**
 * Create invitation
 */
export async function createInvitation(
  data: CreateInvitationData
): Promise<UserInvitation> {
  // Validate: MANAGER and USER must have organizationId
  const role = data.role || UserRole.USER;
  if (
    (role === UserRole.MANAGER || role === UserRole.USER) &&
    !data.organizationId
  ) {
    throw new Error(`${role} role requires organizationId`);
  }

  // STAFF should not have organizationId
  if (role === UserRole.STAFF && data.organizationId) {
    throw new Error('STAFF role should not have organizationId');
  }

  const result = await pool.query<UserInvitation>(
    `INSERT INTO user_invitations (email, role, status, invited_by, expires_at, notes, organization_id)
     VALUES ($1, $2, 'PENDING', $3, $4, $5, $6)
     RETURNING *`,
    [
      data.email,
      role,
      data.invitedBy,
      data.expiresAt || null,
      data.notes || null,
      data.organizationId || null,
    ]
  );
  return result.rows[0];
}

/**
 * Mark invitation as joined
 */
export async function markInvitationAsJoined(email: string): Promise<void> {
  await pool.query(
    "UPDATE user_invitations SET joined_at = NOW(), status = 'ACCEPTED' WHERE email = $1",
    [email]
  );
}

/**
 * Mark invitation as expired
 */
export async function markInvitationAsExpired(email: string): Promise<void> {
  await pool.query(
    "UPDATE user_invitations SET status = 'EXPIRED' WHERE email = $1",
    [email]
  );
}

/**
 * Get all invitations (for admin)
 */
export async function getAllInvitations(
  includeJoined = false
): Promise<UserInvitation[]> {
  const whereClause = includeJoined ? '' : 'WHERE joined_at IS NULL';
  const result = await pool.query<UserInvitation>(
    `SELECT * FROM user_invitations 
     ${whereClause}
     ORDER BY invited_at DESC`
  );
  return result.rows;
}

/**
 * Get invitations by organization (for organization-scoped queries)
 */
export async function getInvitationsByOrganization(
  organizationId: string,
  includeJoined = false
): Promise<UserInvitation[]> {
  const whereConditions = ['organization_id = $1'];
  if (!includeJoined) {
    whereConditions.push('joined_at IS NULL');
  }

  const result = await pool.query<UserInvitation>(
    `SELECT * FROM user_invitations 
     WHERE ${whereConditions.join(' AND ')}
     ORDER BY invited_at DESC`,
    [organizationId]
  );
  return result.rows;
}

/**
 * Delete invitation
 */
export async function deleteInvitation(email: string): Promise<boolean> {
  const result = await pool.query(
    'DELETE FROM user_invitations WHERE email = $1',
    [email]
  );
  return result.rowCount! > 0;
}
