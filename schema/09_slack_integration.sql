-- 09_slack_integration.sql
-- Slack Integration for Multi-tenancy
-- Purpose: Store organization-specific Slack App tokens for OAuth Distribution

CREATE TABLE IF NOT EXISTS organization_slack_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  slack_team_id VARCHAR(50) NOT NULL,
  slack_bot_token TEXT NOT NULL,
  slack_bot_user_id VARCHAR(50),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  CONSTRAINT unique_org_slack UNIQUE(organization_id),
  CONSTRAINT unique_slack_team UNIQUE(slack_team_id)
);

CREATE INDEX idx_slack_config_org ON organization_slack_config(organization_id);

COMMENT ON TABLE organization_slack_config IS 'Stores Slack App installation tokens per organization for multi-tenant Slack integration';
COMMENT ON COLUMN organization_slack_config.slack_team_id IS 'Slack Workspace/Team ID (e.g., T01234ABC)';
COMMENT ON COLUMN organization_slack_config.slack_bot_token IS 'Bot User OAuth Token (xoxb-...) for sending messages';
COMMENT ON COLUMN organization_slack_config.slack_bot_user_id IS 'Bot User ID (e.g., U01234ABC)';
