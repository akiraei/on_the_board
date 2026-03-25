import { pool } from '../db/index.js';

export interface SlackConfig {
  id: string;
  organization_id: string;
  slack_team_id: string;
  slack_bot_token: string;
  slack_bot_user_id: string | null;
  installed_at: string;
  updated_at: string;
}

export interface SaveSlackConfigData {
  organizationId: string;
  slackTeamId: string;
  slackBotToken: string;
  slackBotUserId?: string;
}

/**
 * Save or update Slack configuration for an organization
 */
export async function saveSlackConfig(
  data: SaveSlackConfigData
): Promise<SlackConfig> {
  const result = await pool.query<SlackConfig>(
    `INSERT INTO organization_slack_config 
      (organization_id, slack_team_id, slack_bot_token, slack_bot_user_id)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (organization_id) 
     DO UPDATE SET
       slack_team_id = EXCLUDED.slack_team_id,
       slack_bot_token = EXCLUDED.slack_bot_token,
       slack_bot_user_id = EXCLUDED.slack_bot_user_id,
       updated_at = NOW()
     RETURNING *`,
    [
      data.organizationId,
      data.slackTeamId,
      data.slackBotToken,
      data.slackBotUserId || null,
    ]
  );
  return result.rows[0];
}

/**
 * Get Slack configuration for an organization
 */
export async function getSlackConfig(
  organizationId: string
): Promise<SlackConfig | null> {
  const result = await pool.query<SlackConfig>(
    `SELECT * FROM organization_slack_config WHERE organization_id = $1`,
    [organizationId]
  );
  return result.rows[0] || null;
}

/**
 * Delete Slack configuration for an organization
 */
export async function deleteSlackConfig(
  organizationId: string
): Promise<boolean> {
  const result = await pool.query(
    `DELETE FROM organization_slack_config WHERE organization_id = $1 RETURNING id`,
    [organizationId]
  );
  return result.rowCount !== null && result.rowCount > 0;
}
