# Docker Environments

OnTheBoard supports 3 different Docker environments:

## 1. Local Development (docker-compose.local.yml)

For local development on your machine. Only runs infrastructure services.

**Services:**

- PostgreSQL (port 5432)
- Redis (port 6379)
- nginx (port 80) - optional proxy

**Usage:**

```bash
# Start infrastructure
npm run docker:local

# Run backend & frontend locally
npm run dev:backend
npm run dev:frontend

# Access
http://localhost:3000 (frontend)
http://localhost:3001 (backend)

# Stop
npm run docker:local:down
```

## 2. Dev Server (docker-compose.dev.yml)

For online development/testing server (GCP Instance 1).

**Services:**

- nginx (ports 80, 443) - serves static files + proxy
- Backend (containerized)
- PostgreSQL (ontheboard_dev)
- Redis

**Usage:**

```bash
# Deploy to dev server
./deploy.sh dev

# Or manually
docker-compose -f docker-compose.dev.yml up -d

# Logs
npm run dev:logs
```

## 3. Production Server (docker-compose.prod.yml)

For production server (GCP Instance 2).

**Services:**

- nginx (ports 80, 443) - serves static files + proxy + SSL
- Backend (containerized)
- PostgreSQL (ontheboard with backups)
- Redis (persistent storage)

**Usage:**

```bash
# Deploy to production
./deploy.sh prod

# Or manually
docker-compose -f docker-compose.prod.yml up -d

# Logs
npm run prod:logs
```

## Environment Files

- `.env` - Local development
- `.env.dev` - Dev server (create from .env.dev.example)
- `.env.production` - Production server (create from .env.production.example)

## Quick Start

## Quick Start (Local)

1. Start PostgreSQL and Redis:

```bash
npm run docker:local
```

2. Check status:

```bash
docker-compose -f docker-compose.local.yml ps
```

3. View logs:

```bash
npm run docker:local:logs
```

4. Stop services:

```bash
npm run docker:local:down
```

## Database Schema

Schema files in `./schema/` directory are automatically executed when PostgreSQL starts for the first time.

Files are executed in alphabetical order:

- 01_users.sql
- 02_schedules.sql
- 03_questions.sql
- etc...

## Connecting to Database

From your local machine:

```bash
psql -h localhost -U postgres -d ontheboard
# Password: password
```

From backend app:

```
DATABASE_URL=postgresql://postgres:password@localhost:5432/ontheboard
```

## Redis

Connect from backend:

```
REDIS_HOST=localhost
REDIS_PORT=6379
```

## Data Persistence

Data is persisted in Docker volumes:

- `postgres_data` - PostgreSQL database
- `redis_data` - Redis data

To completely remove data:

```bash
docker-compose -f docker-compose.dev.yml down -v
```
