# API Documentation

ontheboard — REST API 라우팅 구조

## 기본 정보

**Base URL**: `https://api.ontheboard.com`

**인증**: JWT Bearer Token (Google OAuth 2.0)

**타입 정의**: `/types/api.ts` 참조

---

## 공통 응답 형식

### Success Response

```json
{
  "success": true,
  "data": {
    /* 리소스 데이터 */
  }
}
```

### Error Response

```json
{
  "success": false,
  "error": "Error message",
  "code": "ERROR_CODE",
  "details": {
    /* 추가 정보 (선택) */
  }
}
```

### Pagination Response

```json
{
  "items": [
    /* 배열 */
  ],
  "total": 150,
  "schedules": [
    /* 또는 schedules, questions 등 */
  ],
  "total": 150
}
```

### 인증 헤더

```bash
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

---

## 라우터 구조

````
/auth/              - 인증 (Google OAuth, JWT)
  └── 공통
### 예시: Google OAuth 로그인

```bash
# 1. OAuth 시작
GET https://api.ontheboard.com/auth/google

# 2. Google 로그인 후 콜백
# (자동 리디렉트)

# 3. 성공 응답
{
  "user": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "email": "user@example.com",
    "name": "홍길동",
    "role": "MANAGER",
    "organization_id": "660e8400-e29b-41d4-a716-446655440001",
    "avatar_url": "https://...",
    "created_at": "2024-01-15T10:30:00Z"
  },
  "organization": {
    "id": "660e8400-e29b-41d4-a716-446655440001",
    "name": "Acme Corp",
    "slug": "acme"
  },
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
````

### 예시: 현재 사용자 조회

```bash
curl -X GET https://api.ontheboard.com/auth/me \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"

# 응답
{
  "user": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "email": "user@example.com",
    "name": "홍길동",
    "role": "MANAGER",
    "organization_id": "660e8400-e29b-41d4-a716-446655440001"
  }
}
```

/backoffice/ - 백오피스 (STAFF 전용)
├── /organizations
├── /users
└── /invitations

/app/ - 앱 (MANAGER/USER)
├── /users
├── /invitations
├── /schedules

### 예시: 조직 생성 (STAFF)

```bash
curl -X POST https://api.ontheboard.com/backoffice/organizations \
  -H "Authorization: Bearer STAFF_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Acme Corporation",
    "slug": "acme",
    "description": "혁신적인 기술 회사",
    "contract_start_date": "2024-01-01",
    "contract_end_date": "2024-12-31"
  }'

# 응답
{
  "id": "660e8400-e29b-41d4-a716-446655440001",
  "name": "Acme Corporation",
  "slug": "acme",
  "description": "혁신적인 기술 회사",
  "is_active": true,
  "contract_start_date": "2024-01-01",
  "contract_end_date": "2024-12-31",
  "created_at": "2024-01-15T10:30:00Z"
}
```

### 예시: 조직 목록 조회

```bash
curl -X GET "https://api.ontheboard.com/backoffice/organizations?limit=20&offset=0&is_active=true" \
  -H "Authorization: Bearer STAFF_JWT_TOKEN"

# 응답
{
  "organizations": [
    {
      "id": "660e8400-e29b-41d4-a716-446655440001",
      "name": "Acme Corporation",
      "slug": "acme",
      "is_active": true,
      "user_count": 25,
      "created_at": "2024-01-15T10:30:00Z"
    }
  ],
  "total": 1
}
```

├── /questions
├── /onboarding-instances
└── /event-results

````

**프론트엔드 매칭**

- `app.ontheboard.com` → `/app/*`
- `backoffice.ontheboard.com` → `/backoffice/*`

---

## 1. `/auth` - 인증

| Method | Path                    | 권한   | 설명                                   |
| ------ | ----------------------- | ------ | -------------------------------------- |
| GET    | `/auth/google`          | Public | Google OAuth 리디렉션                  |
| GET    | `/auth/google/callback` | Public | OAuth 콜백, JWT 발급 (`LoginResponse`) |
| GET    | `/auth/me`              | All    | 현재 사용자 정보                       |
| POST   | `/auth/logout`          | All    | 로그아웃                               |

**초대 기반 회원가입**

- 초대받은 이메일만 가입 가능
- OAuth 성공 시 `user_invitations` 확인
- 초대 상태를 `ACCEPTED`로 변경 후 `users` 테이블에 생성

---

## 2. `/backoffice` - 백오피스 (STAFF 전용)

### 2.1. `/backoffice/organizations` - 조직 관리

| Method | Path                            | Body/Query      &limit&offset` |
| POST   | `/app/schedules`     | MANAGER       | `CreateScheduleRequest` |
| GET    | `/app/schedules/:id` | MANAGER, USER | -                       |
| PATCH  | `/app/schedules/:id` | MANAGER       | `UpdateScheduleRequest` |
| DELETE | `/app/schedules/:id` | MANAGER       | -                       |

**참조**: `/types/models.ts` - `Schedule`

### 예시: 스케줄 생성 (MANAGER)

```bash
curl -X POST https://api.ontheboard.com/app/schedules \
  -H "Authorization: Bearer MANAGER_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "신입 개발자 온보딩",
    "description": "4주 과정의 개발자 온보딩 프로그램",
    "is_active": true
  }'

# 응답
{
  "id": "770e8400-e29b-41d4-a716-446655440002",
  "name": "신입 개발자 온보딩",
  "description": "4주 과정의 개발자 온보딩 프로그램",
  "is_active": true,
  "organization_id": "660e8400-e29b-41d4-a716-446655440001",
  "created_by": "550e8400-e29b-41d4-a716-446655440000",
  "created_at": "2024-01-15T10:30:00Z"
}
````

### 예시: 스케줄 목록 조회 (페이지네이션)

````bash
curl -X GET "https://api.ontheboard.com/app/schedules?limit=20&offset=0" \
  -H "Authorization: Bearer MANAGER_JWT_TOKEN"

# 응답
{
  "schedules": [
    {
      "id": "770e8400-e29b-41d4-a716-446655440002",
      "name": "신입 개발자 온보딩",
      "description": "4주 과정",
      "is_active": true,
      "created_at": "2024-01-15T10:30:00Z"
    }
  ],
  "total": 5
}
``:id` | -                              | -                          |

**비즈니스 규칙**

- STAFF만 접근 가능
- `slug`는 고유해야 함
- 삭제는 소프트 삭제 (`deleted_at` 설정)

---

### 2.2. `/backoffice/users` - 사용자 관리limit&offset`         |
| POST   | `/app/questions`     | MANAGER       | `CreateQuestionRequest` |
| GET    | `/app/questions/:id` | MANAGER, USER | -                       |
| PATCH  | `/app/questions/:id` | MANAGER       | `UpdateQuestionRequest` |
| DELETE | `/app/questions/:id` | MANAGER       | -                       |

**질문 타입**: `quiz`, `meeting`

**참조**: `/types/models.ts` - `Question`, `QuestionType`

### 예시: 퀴즈 문제 생성 (MANAGER)

```bash
curl -X POST https://api.ontheboard.com/app/questions \
  -H "Authorization: Bearer MANAGER_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "type": "quiz",
    "title": "회사의 핵심 가치는?",
    "content": "우리 회사의 3가지 핵심 가치를 선택하세요",
    "options": ["고객 중심", "혁신", "협업", "효율성"],
    "correct_answer": "고객 중심,혁신,협업"
  }'

# 응답
{
  "question": {
    "id": "880e8400-e29b-41d4-a716-446655440003",
### 예시: 온보딩 인스턴스 생성 (MANAGER)

```bash
curl -X POST https://api.ontheboard.com/app/onboarding-instances \
  -H "Authorization: Bearer MANAGER_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "schedule_id": "770e8400-e29b-41d4-a716-446655440002",
    "user_id": "550e8400-e29b-41d4-a716-446655440000",
    "start_date": "2024-01-15"
  }'

# 응답
{
  "id": "990e8400-e29b-41d4-a716-446655440004",
  "schedule_id": "770e8400-e29b-41d4-a716-446655440002",
  "user_id": "550e8400-e29b-41d4-a716-446655440000",
  "start_date": "2024-01-15",
  "status": "ACTIVE",
  "progress_percentage": 0,
  "organization_id": "660e8400-e29b-41d4-a716-446655440001",
  "created_at": "2024-01-15T10:30:00Z"
}
````

### 예시: 온보딩 진행률 조회

```bash
curl -X GET https://api.ontheboard.com/app/onboarding-instances/990e8400-e29b-41d4-a716-446655440004 \
  -H "Authorization: Bearer USER_JWT_TOKEN"

# 응답
{
  "id": "990e8400-e29b-41d4-a716-446655440004",
  "schedule": {
    "id": "770e8400-e29b-41d4-a716-446655440002",
    "name": "신입 개발자 온보딩"
  },
  "user": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "name": "홍길동"
  },
  "start_date": "2024-01-15",
  "status": "ACTIVE",
  "progress_percentage": 35,
  "total_events": 20,
  "completed_events": 7,
  "pending_events": 13
}
```

    "type": "quiz",
    "title": "회사의 핵심 가치는?",
    "content": "우리 회사의 3가지 핵심 가치를 선택하세요",
    "options": ["고객 중심", "혁신", "협업", "효율성"],
    "correct_answer": "고객 중심,혁신,협업",
    "organization_id": "660e8400-e29b-41d4-a716-446655440001",
    "created_at": "2024-01-15T10:30:00Z"

}
}

````

### 예시: 문제 목록 조회

```bash
curl -X GET "https://api.ontheboard.com/app/questions?limit=20&offset=0" \
  -H "Authorization: Bearer MANAGER_JWT_TOKEN"

# 응답
{
  "questions": [
    {
      "id": "880e8400-e29b-41d4-a716-446655440003",
      "type": "quiz",
      "title": "회사의 핵심 가치는?",
      "content": "우리 회사의 3가지 핵심 가치를 선택하세요",
      "options": ["고객 중심", "혁신", "협업", "효율성"],
      "order_index": 0,
      "created_at": "2024-01-15T10:30:00Z"
    }
  ],
  "total": 15
}
``
**조회 범위**

- STAFF는 모든 조직 사용자 조회 가능
- `organization_id` 파라미터로 필터링

---

### 2.3. `/backoffice/invitations` - 초대 관리

| Method | Path                             | Request Type              | Response Type      |
| ------ | -------------------------------- | ------------------------- | ------------------ |
| GET    | `/backoffice/invitations`        | `?status&organization_id` | `UserInvitation[]` |
| POST   | `/backoffice/invitations`        | `CreateInvitationRequest` | `UserInvitation`   |
| DELETE | `/backoffice/invitations/:email` | -                         | -                  |

**STAFF 초대 권한**

- STAFF 역할 초대 가능 (`organization_id = null`)
- 모든 조직의 초대 조회/관리 가능

---

## 에러 코드

| 코드 | HTTP Status | 설명 |
|------|-------------|------|
| `UNAUTHORIZED` | 401 | 인증 실패 (토큰 없음/만료) |
| `FORBIDDEN` | 403 | 권한 없음 (역할 불일치) |
| `NOT_FOUND` | 404 | 리소스 없음 |
| `VALIDATION_ERROR` | 400 | 입력 검증 실패 |
| `DUPLICATE` | 409 | 중복 리소스 (slug, email 등) |
| `INTERNAL_ERROR` | 500 | 서버 오류 |

### 에러 응답 예시

```json
{
  "success": false,
  "error": "Validation failed",
  "code": "VALIDATION_ERROR",
  "details": [
    {
      "field": "name",
      "message": "Name is required"
    },
    {
      "field": "email",
      "message": "Invalid email format"
    }
  ]
}
````

---

## 참조

- **타입 정의**: `/types/api.ts`, `/types/models.ts`, `/types/constants.ts`
- **스키마**: `/schema/README.md`
- **도메인**: `/DOMAIN.md`
- | **테스트**: `/backend/TESTING | 권한                  | 설명                |
  | ----------------------------- | --------------------- | ------------------- | ---------------------------------------- |
  | GET                           | `/app/users`          | MANAGER             | 조직 내 사용자 목록 (`?page&limit&role`) |
  | GET                           | `/app/users/:id`      | MANAGER, USER(본인) | 사용자 상세                              |
  | PATCH                         | `/app/users/:id/role` | MANAGER             | 역할 변경 (USER ↔ MANAGER)               |
  | DELETE                        | `/app/users/:id`      | MANAGER, USER(본인) | 사용자 삭제                              |

**조직 격리**

- MANAGER: 자신의 조직 사용자만 자동 필터링
- USER: 본인만 조회 가능

**역할 변경 규칙**

- MANAGER만 역할 변경 가능
- 같은 조직 내에서만 가능
- STAFF 역할 변경 불가

---

### 3.2. `/app/invitations` - 초대

| Method | Path                      | 권한    | Request Type              |
| ------ | ------------------------- | ------- | ------------------------- |
| GET    | `/app/invitations`        | MANAGER | `?status`                 |
| POST   | `/app/invitations`        | MANAGER | `CreateInvitationRequest` |
| DELETE | `/app/invitations/:email` | MANAGER | -                         |

**초대 권한**

- MANAGER: MANAGER/USER 초대 가능 (자신의 `organization_id`)
- STAFF 초대 불가

**초대 흐름**

1. MANAGER가 이메일로 초대 생성
2. 초대받은 사용자가 Google OAuth 로그인
3. `user_invitations` 확인 후 가입
4. 초대 상태 → `ACCEPTED`

---

### 3.3. `/app/schedules` - 스케줄

| Method | Path                 | 권한          | Request Type            |
| ------ | -------------------- | ------------- | ----------------------- |
| GET    | `/app/schedules`     | MANAGER, USER | `?is_active`            |
| POST   | `/app/schedules`     | MANAGER       | `CreateScheduleRequest` |
| GET    | `/app/schedules/:id` | MANAGER, USER | -                       |
| PATCH  | `/app/schedules/:id` | MANAGER       | `UpdateScheduleRequest` |
| DELETE | `/app/schedules/:id` | MANAGER       | -                       |

**참조**: `/types/models.ts` - `Schedule`

---

### 3.4. `/app/questions` - 질문

| Method | Path                 | 권한          | Request Type            |
| ------ | -------------------- | ------------- | ----------------------- |
| GET    | `/app/questions`     | MANAGER, USER | `?question_type`        |
| POST   | `/app/questions`     | MANAGER       | `CreateQuestionRequest` |
| PATCH  | `/app/questions/:id` | MANAGER       | `UpdateQuestionRequest` |
| DELETE | `/app/questions/:id` | MANAGER       | -                       |

**질문 타입**: `MULTIPLE_CHOICE`, `TRUE_FALSE`, `SHORT_ANSWER`

**참조**: `/types/models.ts` - `Question`, `QuestionType`

---

### 3.5. `/app/onboarding-instances` - 온보딩 인스턴스

| Method | Path                                   | 권한                | Request Type                      |
| ------ | -------------------------------------- | ------------------- | --------------------------------- |
| GET    | `/app/onboarding-instances`            | MANAGER, USER       | `?status&user_id`                 |
| POST   | `/app/onboarding-instances`            | MANAGER             | `CreateOnboardingInstanceRequest` |
| GET    | `/app/onboarding-instances/:id`        | MANAGER, USER(본인) | -                                 |
| PATCH  | `/app/onboarding-instances/:id/status` | MANAGER             | `{ status }`                      |
| DELETE | `/app/onboarding-instances/:id`        | MANAGER             | -                                 |

**상태 전환**

- `ACTIVE` → `PAUSED`, `COMPLETED`, `CANCELLED`
- `PAUSED` → `ACTIVE`, `CANCELLED`

**참조**: `/types/models.ts` - `OnboardingInstance`, `OnboardingStatus`

---

### 3.6. `/app/event-results` - 이벤트 결과

| Method | Path                                          | 권한                | Request Type               |
| ------ | --------------------------------------------- | ------------------- | -------------------------- |
| POST   | `/app/event-results`                          | USER                | `SubmitEventResultRequest` |
| GET    | `/app/event-results/:id`                      | MANAGER, USER(본인) | -                          |
| GET    | `/app/onboarding-instances/:id/event-results` | MANAGER, USER(본인) | -                          |

**참조**: `/types/models.ts` - `EventResult`

---

## 멀티테넌시 & 권한

### 라우터별 미들웨어

```typescript
// /backoffice - STAFF 전용
app.use('/backoffice', requireStaff, backofficeRouter);

// /app - MANAGER/USER, organization_id 자동 주입
app.use('/app', requireAuth, organizationFilter, appRouter);

// /auth - 공통
app.use('/auth', authRouter);
```

### 데이터 격리

```typescript
// /app/* 미들웨어: organization_id 자동 주입
function organizationFilter(req, res, next) {
  req.organizationId = req.user.organizationId;
  next();
}

// /backoffice/* 미들웨어: organization_id 파라미터 허용
function requireStaff(req, res, next) {
  if (req.user.role !== 'STAFF') {
    return res.status(403).json({ error: 'STAFF only' });
  }
  next();
}
```

### 역할별 권한

| 역할        | 권한                                                   |
| ----------- | ------------------------------------------------------ |
| **STAFF**   | 조직 생성/관리, STAFF 초대, 모든 조직 데이터 조회      |
| **MANAGER** | 조직 내 모든 리소스 CRUD, USER/MANAGER 초대, 역할 변경 |
| **USER**    | 본인 온보딩 인스턴스 조회/제출                         |

---

## 참조

- **타입 정의**: `/types/api.ts`, `/types/models.ts`
- **스키마**: `/schema/README.md`
- **도메인**: `/DOMAIN.md`
