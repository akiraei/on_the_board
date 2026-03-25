import { Pool } from 'pg';

/**
 * Test database utilities
 */
export class TestDatabase {
  private pool: Pool;

  constructor(pool: Pool) {
    this.pool = pool;
  }

  /**
   * Clean all tables in order (respects foreign keys)
   */
  async cleanup(): Promise<void> {
    await this.pool.query('BEGIN');
    try {
      // Order matters due to foreign keys
      await this.pool.query('DELETE FROM event_results');
      await this.pool.query('DELETE FROM events');
      await this.pool.query('DELETE FROM onboarding_instances');
      await this.pool.query('DELETE FROM questions');
      await this.pool.query('DELETE FROM schedules');
      await this.pool.query('DELETE FROM user_invitations');
      await this.pool.query('DELETE FROM users');
      await this.pool.query('DELETE FROM organization_slack_config');
      await this.pool.query('DELETE FROM organizations');
      await this.pool.query('COMMIT');
    } catch (error) {
      await this.pool.query('ROLLBACK');
      throw error;
    }
  }

  /**
   * Reset sequences for test data consistency
   */
  async resetSequences(): Promise<void> {
    // Add if you use SERIAL IDs
  }

  /**
   * Close database connection
   */
  async close(): Promise<void> {
    await this.pool.end();
  }
}

/**
 * Create test-specific database helpers
 */
export function createTestDb(pool: Pool): TestDatabase {
  return new TestDatabase(pool);
}
