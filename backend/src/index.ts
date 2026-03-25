import app from './app.js';
import { config } from './config/index.js';
import { validateEnv } from './config/validateEnv.js';
import { pool } from './db/index.js';
import logger from './utils/logger.js';
import { startAllJobs } from './jobs/notificationJobs.js';

const startServer = async () => {
  try {
    // Validate environment variables
    validateEnv();

    // Test database connection
    await pool.query('SELECT NOW()');
    console.log('✅ Database connection successful');

    // Start scheduled jobs
    startAllJobs();
    console.log('⏰ Scheduled jobs started');

    // Start server
    app.listen(config.port, () => {
      console.log(`🚀 Server running on http://localhost:${config.port}`);
      console.log(`📝 Environment: ${config.env}`);
      logger.info('Server started', {
        port: config.port,
        environment: config.env,
        nodeVersion: process.version,
      });
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    logger.critical('Failed to start server', {}, error as Error);
    process.exit(1);
  }
};

// Handle graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM signal received: closing HTTP server');
  logger.info('SIGTERM received, shutting down gracefully');
  await pool.end();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('SIGINT signal received: closing HTTP server');
  logger.info('SIGINT received, shutting down gracefully');
  await pool.end();
  process.exit(0);
});

startServer();
