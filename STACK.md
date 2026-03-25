# STACK.md

ontheboard — Technical Stack

## Backend

- **Node.js 20+ (LTS)**
- **TypeScript**
- **Express** (REST API)
- **PostgreSQL 16+**
- **BullMQ** (Redis 기반 스케줄러)
- **Passport.js** + **passport-google-oauth20** (구글 OAuth, Invitation 기반)
- **Bolt for JavaScript** (슬랙 연동)
- **jsonwebtoken** (JWT 인증)
- **@google-cloud/logging** (GCP Cloud Logging)

---

## Frontend

- **Next.js 14+ (App Router)**
- **React 18+**
- **TypeScript**
- **Tailwind CSS**
- **React Query (TanStack Query)**

---

## Infrastructure

- **GCP Compute Engine** (단일 인스턴스)
- **Docker** + **Docker Compose**
- **nginx** (컨테이너, 리버스 프록시 & SSL)
- **PostgreSQL** (컨테이너)
- **Redis** (컨테이너)

---

## Development

- **ESLint** + **Prettier**
- **pnpm**
