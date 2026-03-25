import { beforeAll, afterAll, beforeEach } from '@jest/globals';
import { pool } from '../../db/index.js';
import { createTestDb } from './db.js';

const testDb = createTestDb(pool);

/**
 * Global test setup
 * Run once before all tests
 */
beforeAll(async () => {
  // Verify database connection
  try {
    await pool.query('SELECT 1');
    console.log('✓ Test database connected');
  } catch (error) {
    console.error('✗ Test database connection failed:', error);
    throw error;
  }
});

/**
 * Clean database before each test
 * Ensures test isolation
 */
beforeEach(async () => {
  await testDb.cleanup();
});

/**
 * Global test teardown
 * Run once after all tests
 */
afterAll(async () => {
  await testDb.cleanup();
  await testDb.close();
  console.log('✓ Test database closed');
});
