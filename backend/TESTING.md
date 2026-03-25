# Testing Guide

## Setup

1. Install dependencies:

```bash
npm install
```

2. Create test database:

```bash
# Connect to PostgreSQL
psql -U postgres

# Create test database
CREATE DATABASE ontheboard_test;

# Run migrations on test database
psql -U postgres -d ontheboard_test -f schema/01_users.sql
psql -U postgres -d ontheboard_test -f schema/02_schedules.sql
psql -U postgres -d ontheboard_test -f schema/03_questions.sql
psql -U postgres -d ontheboard_test -f schema/04_events.sql
psql -U postgres -d ontheboard_test -f schema/05_onboarding_instances.sql
psql -U postgres -d ontheboard_test -f schema/06_event_results.sql
psql -U postgres -d ontheboard_test -f schema/07_slack_notifications.sql
```

3. Configure test environment:

```bash
cp .env.test.example .env.test
# Edit .env.test with your test database credentials
```

## Running Tests

### Run all tests

```bash
npm test
```

### Run tests in watch mode

```bash
npm run test:watch
```

### Run tests with coverage

```bash
npm run test:coverage
```

### Run specific test file

```bash
npm test -- jwt.test.ts
```

## Test Structure

- `__tests__/` - Test files
  - `jwt.test.ts` - JWT utility tests
  - `userService.test.ts` - User service tests
  - `auth.test.ts` - Auth routes integration tests
  - `setup.ts` - Test database setup/teardown utilities

## Test Database

Tests use a separate `ontheboard_test` database to avoid interfering with development data.

Each test suite:

- Cleans up its own data after running
- Uses unique test emails (e.g., `test@example.com`)
- Runs migrations automatically (if configured)

## Writing Tests

### Unit Tests

Test individual functions/services in isolation:

```typescript
describe('MyService', () => {
  it('should do something', () => {
    const result = myFunction();
    expect(result).toBe(expected);
  });
});
```

### Integration Tests

Test API endpoints with supertest:

```typescript
import request from 'supertest';
import app from '../app.js';

describe('API Endpoint', () => {
  it('should return data', async () => {
    const response = await request(app).get('/api/endpoint').expect(200);

    expect(response.body).toHaveProperty('data');
  });
});
```

## Coverage

Target coverage: 80%+ for critical paths (auth, services, core business logic)

View coverage report:

```bash
npm run test:coverage
open coverage/lcov-report/index.html
```

## CI/CD

Tests should run in CI pipeline before deployment:

```bash
npm run test:coverage
```

## Troubleshooting

### Database connection errors

- Ensure PostgreSQL is running
- Check `.env.test` credentials
- Verify test database exists

### Module resolution errors

- Clear Jest cache: `npm test -- --clearCache`
- Ensure ES modules are configured correctly

### Timeout errors

- Increase Jest timeout in test file:

```typescript
jest.setTimeout(10000); // 10 seconds
```
