import { describe, it, expect, beforeEach } from '@jest/globals';
import { pool } from '../../../db/index.js';
import * as slackConfigService from '../../../services/slackConfigService.js';
import '../../helpers/setup.js';

describe('SlackConfigService - Multi-tenancy Slack Integration', () => {
  let orgAId: string;
  let orgBId: string;

  beforeEach(async () => {
    // Create two organizations for testing
    const orgAResult = await pool.query(
      `INSERT INTO organizations (name, domain) VALUES ($1, $2) RETURNING id`,
      ['Company A', 'company-a.com']
    );
    orgAId = orgAResult.rows[0].id;

    const orgBResult = await pool.query(
      `INSERT INTO organizations (name, domain) VALUES ($1, $2) RETURNING id`,
      ['Company B', 'company-b.com']
    );
    orgBId = orgBResult.rows[0].id;
  });

  describe('saveSlackConfig', () => {
    it('should save Slack configuration for an organization', async () => {
      const config = await slackConfigService.saveSlackConfig({
        organizationId: orgAId,
        slackTeamId: 'T01234ABC',
        slackBotToken: 'xoxb-1234-5678-company-a-token',
        slackBotUserId: 'U01234ABC',
      });

      expect(config.id).toBeDefined();
      expect(config.organization_id).toBe(orgAId);
      expect(config.slack_team_id).toBe('T01234ABC');
      expect(config.slack_bot_token).toBe('xoxb-1234-5678-company-a-token');
      expect(config.slack_bot_user_id).toBe('U01234ABC');
      expect(config.installed_at).toBeDefined();
    });

    it('should update existing config if organization already has Slack configured', async () => {
      // First save
      await slackConfigService.saveSlackConfig({
        organizationId: orgAId,
        slackTeamId: 'T01234ABC',
        slackBotToken: 'xoxb-old-token',
        slackBotUserId: 'U01234ABC',
      });

      // Update with new token
      const updated = await slackConfigService.saveSlackConfig({
        organizationId: orgAId,
        slackTeamId: 'T01234ABC',
        slackBotToken: 'xoxb-new-token',
        slackBotUserId: 'U01234ABC',
      });

      expect(updated.slack_bot_token).toBe('xoxb-new-token');

      // Verify only one config exists
      const configs = await pool.query(
        'SELECT * FROM organization_slack_config WHERE organization_id = $1',
        [orgAId]
      );
      expect(configs.rows.length).toBe(1);
    });
  });

  describe('getSlackConfig', () => {
    it('should retrieve Slack config for an organization', async () => {
      await slackConfigService.saveSlackConfig({
        organizationId: orgAId,
        slackTeamId: 'T01234ABC',
        slackBotToken: 'xoxb-1234-company-a-token',
        slackBotUserId: 'U01234ABC',
      });

      const config = await slackConfigService.getSlackConfig(orgAId);

      expect(config).not.toBeNull();
      expect(config?.organization_id).toBe(orgAId);
      expect(config?.slack_bot_token).toBe('xoxb-1234-company-a-token');
    });

    it('should return null if organization has no Slack config', async () => {
      const config = await slackConfigService.getSlackConfig(orgAId);
      expect(config).toBeNull();
    });

    it('should isolate Slack configs between organizations', async () => {
      // Save config for Org A
      await slackConfigService.saveSlackConfig({
        organizationId: orgAId,
        slackTeamId: 'T_ORG_A',
        slackBotToken: 'xoxb-org-a-token',
        slackBotUserId: 'U_ORG_A',
      });

      // Save config for Org B
      await slackConfigService.saveSlackConfig({
        organizationId: orgBId,
        slackTeamId: 'T_ORG_B',
        slackBotToken: 'xoxb-org-b-token',
        slackBotUserId: 'U_ORG_B',
      });

      // Verify isolation
      const configA = await slackConfigService.getSlackConfig(orgAId);
      const configB = await slackConfigService.getSlackConfig(orgBId);

      expect(configA?.slack_bot_token).toBe('xoxb-org-a-token');
      expect(configB?.slack_bot_token).toBe('xoxb-org-b-token');
      expect(configA?.slack_team_id).not.toBe(configB?.slack_team_id);
    });
  });

  describe('deleteSlackConfig', () => {
    it('should delete Slack config for an organization', async () => {
      await slackConfigService.saveSlackConfig({
        organizationId: orgAId,
        slackTeamId: 'T01234ABC',
        slackBotToken: 'xoxb-token',
        slackBotUserId: 'U01234ABC',
      });

      const deleted = await slackConfigService.deleteSlackConfig(orgAId);
      expect(deleted).toBe(true);

      const config = await slackConfigService.getSlackConfig(orgAId);
      expect(config).toBeNull();
    });

    it('should return false if no config exists', async () => {
      const deleted = await slackConfigService.deleteSlackConfig(orgAId);
      expect(deleted).toBe(false);
    });
  });

  describe('MVP Question: Can one Slack App support multiple organizations?', () => {
    it('should support multiple organizations with different Slack workspaces', async () => {
      // Company A installs Slack App
      const configA = await slackConfigService.saveSlackConfig({
        organizationId: orgAId,
        slackTeamId: 'T_COMPANY_A',
        slackBotToken: 'xoxb-company-a-workspace-token',
        slackBotUserId: 'U_BOT_A',
      });

      // Company B installs Slack App
      const configB = await slackConfigService.saveSlackConfig({
        organizationId: orgBId,
        slackTeamId: 'T_COMPANY_B',
        slackBotToken: 'xoxb-company-b-workspace-token',
        slackBotUserId: 'U_BOT_B',
      });

      // Company C doesn't install Slack App
      const orgCResult = await pool.query(
        `INSERT INTO organizations (name, domain) VALUES ($1, $2) RETURNING id`,
        ['Company C', 'company-c.com']
      );
      const orgCId = orgCResult.rows[0].id;

      // Verify each organization has independent Slack configuration
      expect(configA.organization_id).toBe(orgAId);
      expect(configB.organization_id).toBe(orgBId);

      const retrievedA = await slackConfigService.getSlackConfig(orgAId);
      const retrievedB = await slackConfigService.getSlackConfig(orgBId);
      const retrievedC = await slackConfigService.getSlackConfig(orgCId);

      // Company A and B have configs
      expect(retrievedA?.slack_bot_token).toBe(
        'xoxb-company-a-workspace-token'
      );
      expect(retrievedB?.slack_bot_token).toBe(
        'xoxb-company-b-workspace-token'
      );

      // Company C has no config
      expect(retrievedC).toBeNull();

      // One Slack App supports multiple organizations ✓
    });
  });
});
