/**
 * Environment variable validation
 * Ensures all required environment variables are set before server starts
 */

export function validateEnv(): void {
  const required = [
    'JWT_SECRET',
    'GOOGLE_CLIENT_ID',
    'GOOGLE_CLIENT_SECRET',
    'DB_HOST',
    'DB_NAME',
    'DB_USER',
    'DB_PASSWORD',
  ];

  const missing = required.filter((key) => !process.env[key]);

  if (missing.length > 0) {
    console.error('\n❌ Missing required environment variables:');
    missing.forEach((key) => console.error(`   - ${key}`));
    console.error(
      '\n💡 Please check your .env file and ensure all required variables are set.'
    );
    console.error('   See .env.example for reference.\n');
    process.exit(1);
  }

  // Validate port
  const port = process.env.PORT;
  if (port && isNaN(parseInt(port, 10))) {
    console.error('\n❌ PORT must be a valid number\n');
    process.exit(1);
  }

  console.log('✅ Environment variables validated');
}
