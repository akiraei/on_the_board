# OnTheBoard Backend

Backend API server for OnTheBoard onboarding automation platform.

## Tech Stack

- **Runtime**: Node.js 20+ (LTS)
- **Language**: TypeScript
- **Framework**: Express
- **Database**: PostgreSQL 16+
- **Cache/Queue**: Redis + BullMQ
- **Auth**: Passport.js + Google OAuth (Invitation-based)
- **Slack**: Bolt for JavaScript (Multi-tenant OAuth)
- **Validation**: Zod for type-safe request validation

## Production Features

### Security & Validation

- ✅ Environment variable validation at startup
- ✅ Request validation with Zod schemas
- ✅ CORS configuration with whitelisted origins
- ✅ JWT token authentication
- ✅ Role-based access control (STAFF/MANAGER/USER)

### Data Management

- ✅ Pagination with total count for all list endpoints
- ✅ Soft delete for schedules, events, questions
- ✅ Multi-tenant organization isolation
- ✅ Standardized error responses

### Code Quality

- ✅ 115 comprehensive unit tests
- ✅ TypeScript strict mode
- ✅ ESLint with zero errors
- ✅ Clean architecture with service layer

## Setup

1. Install dependencies:

```bash
npm install
```

2. Setup environment variables:

```bash
cp .env.example .env
# Edit .env with your credentials
```

3. Run database migrations:

```bash
# From project root
psql -U postgres -d ontheboard -f schema/01_users.sql
psql -U postgres -d ontheboard -f schema/02_schedules.sql
# ... continue with all schema files
```

4. Start development server:

```bash
npm run dev
```

## Project Structure

```
backend/
├── src/
│   ├── config/        # Configuration
│   ├── db/            # Database connection
│   ├── middleware/    # Express middleware
│   ├── routes/        # API routes
│   ├── controllers/   # Request handlers
│   ├── services/      # Business logic
│   ├── jobs/          # BullMQ jobs
│   ├── utils/         # Helper functions
│   ├── app.ts         # Express app
│   └── index.ts       # Entry point
├── package.json
└── tsconfig.json
```

## Development

- `npm run dev` - Start development server with hot reload
- `npm run build` - Build for production
- `npm start` - Start production server
- `npm run lint` - Run ESLint
- `npm run format` - Format code with Prettier

## API Endpoints

See `../types/api.ts` for request/response types.

- `GET /health` - Health check
- `GET /api` - API info
- Auth, Users, Schedules, Events endpoints to be implemented
