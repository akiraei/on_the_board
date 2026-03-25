# CLAUDE.md

ontheboard — AI Development Guide

## 1. 프로젝트 개요 (Project Overview)

**ontheboard**는 조직의 온보딩을 사람의 기억이 아닌 시스템으로 자동화하는 플랫폼입니다.

### 핵심 아이디어

- 온보딩을 **이벤트 기반 시스템**으로 전환
- 시간 기반 스케줄 (입사일 +N일)
- 슬랙을 1차 인터페이스로 사용
- 관리자는 관측, 신규 입사자는 실행

### 현재 단계

- ✅ **MVP 설계 완료**
- ✅ **기술 스택 확정**
- ✅ **데이터베이스 스키마 완료**
- ✅ **API 설계 완료**
- ✅ **멀티테넌시 백엔드 구현 완료**
- ✅ **TDD 기반 유닛 테스트 완료** (48/50 passing)
- 🚧 **프론트엔드 구현 진행 중**

---

## 2. 문서 구조 (Documentation Structure)

이 프로젝트는 다음 문서들로 구성됩니다:

### 핵심 문서

- **CLAUDE.md** ← AI 작업 가이드 (이 문서)
- **PURPOSE.md** ← 프로젝트 존재 이유, 철학, 설계 원칙
- **MVP.md** ← MVP 범위, 포함/제외 기능, 검증 목표
- **STACK.md** ← 기술 스택 정의

### 사용자 문서

- **persona/staff.persona.md** ← 서비스 운영자 페르소나 (STAFF)
- **persona/manager.persona.md** ← 관리자 페르소나 (MANAGER)
- **persona/user.persona.md** ← 신규 입사자 페르소나 (USER)

### 설계 문서

- **API.md** ← REST API 스펙 (완료)
- **schema/README.md** ← 데이터베이스 스키마 설계 (완료)
- **DOMAIN.md** ← 도메인 및 환경 구성 가이드 (완료)
- **DOCKER.md** ← Docker 환경 설정 (완료)
- **DEPLOYMENT.md** ← 배포 가이드 (완료)

### 문서 읽는 순서

1. **CLAUDE.md** (이 문서) - 전체 맥락 파악
2. **PURPOSE.md** - 왜 만드는지
3. **MVP.md** - 무엇을 만드는지
4. **STACK.md** - 어떻게 만드는지
5. **persona/\*.persona.md** - 누구를 위해 만드는지

---

## 3. 기술 스택 요약 (Tech Stack Summary)

### Backend

- Node.js 20+ (TypeScript)
- Express (REST API)
- PostgreSQL 16+
- BullMQ (스케줄러)
- Bolt for JavaScript (슬랙)
- @google-cloud/logging

### Frontend

- Next.js 14+ (App Router)
- React 18+ (TypeScript)
- Tailwind CSS
- React Query

### Infrastructure

- GCP Compute Engine (단일 인스턴스)
- Docker + Docker Compose
- nginx (컨테이너, 리버스 프록시)
- PostgreSQL (컨테이너)
- Redis (컨테이너)

### Development

- ESLint + Prettier
- pnpm

---

## 4. 개발 원칙 (Development Principles)

### 4.1 코드 작성 원칙

**1) 명시성 우선 (Explicit over Implicit)**

- 추상화보다 명시적 코드
- 매직보다 반복을 선택

**2) 타입 안전성**

- TypeScript strict mode
- API 요청/응답 타입 정의
- DB 스키마 타입 자동 생성 (Prisma or TypeORM)

**3) 이벤트 기반 설계**

- 온보딩의 모든 것은 이벤트
- 퀴즈, 미팅, 과제 모두 이벤트로 표현
- BullMQ로 시간 기반 이벤트 처리

**4) 시간 중심 설계**

- 입사일 기준 상대 시간 (startDate + N days)
- UTC 저장, 표시는 로컬 시간
- 스케줄은 Day/Week 단위

### 4.2 API 설계 원칙

**REST 기반**

```
GET    /api/schedules
POST   /api/events
PUT    /api/quizzes/:id
DELETE /api/users/:id
```

**응답 구조 통일**

```typescript
{
  success: boolean;
  data?: T;
  error?: { code: string; message: string };
}
```

### 4.3 데이터베이스 원칙

- 관계형 모델 (PostgreSQL)
- 스케줄은 템플릿과 인스턴스 분리
- 이벤트 결과는 별도 테이블 기록
- 소프트 삭제 (deleted_at)

---

## 5. 핵심 도메인 모델 (Core Domain)

### 주요 엔티티

**0) User (사용자)**

- Invitation 기반 회원가입
- 관리자가 이메일로 초대장 발송
- 구글 OAuth로 인증 (초대 확인 후)
- 역할: MANAGER (관리자) / USER (신규 입사자)
- 슬랙 연동 (선택적)
  **1) Schedule (온보딩 스케줄 템플릿)**

- 조직의 온보딩 템플릿
- Day/Week 단위 구조
- 재사용 가능

**2) OnboardingInstance (실행 중인 온보딩)**

- 신규 입사자별로 생성
- 입사일(startDate) 기준
- 진척률 계산

**3) Event (온보딩 이벤트)**

- 타입: quiz, meeting, task
- 상대 시간 기준 (입사일 +N)
- 알람 설정

**4) EventResult (이벤트 완료 기록)**

- 완료 여부
- 결과 데이터 (점수, 응답 등)
- 완료 시간

**5) Quiz & QuizBank**

- 문제 은행
- 퀴즈 구성
- 응답 기록

**6) User**

- 역할: manager, user
- 슬랙 연동 정보

---

## 6. MVP 검증 기준 (MVP Validation Criteria)

코드 구현 시 다음 질문에 "예"라고 답할 수 있어야 합니다:

- [ ] 신규 구성원이 오늘 무엇을 해야 하는지 시스템이 알려주는가?
- [ ] 퀴즈·미팅·체크인이 일정 기반 이벤트로 관리되는가?
- [ ] 완료 여부와 결과가 시스템에 의해 기록되는가?
- [ ] 운영자가 설명 없이 온보딩을 반복 실행할 수 있는가?
- [ ] 운영자가 온보딩 상태를 한눈에 관측할 수 있는가?
- [ ] 슬랙 알람이 지연 없이 발송되는가?
- [ ] 입사일 +N일 기반 스케줄을 표현할 수 있는가?

---

## 7. 작업 우선순위 (Task Priority)

### Phase 1: 데이터 설계

1. **SCHEMA.md 작성**
   - 테이블 구조 정의
   - 관계 설정
   - 제약조건 명시

2. **API.md 작성**
   - 엔드포인트 목록
   - 요청/응답 스펙
   - 인증/권한

### Phase 2: 백엔드 구현

1. 프로젝트 초기화
2. DB 스키마 구현 (Prisma or TypeORM)
3. REST API 구현
4. BullMQ 스케줄러 구현
5. 슬랙 연동 구현

### Phase 3: 프론트엔드 구현

1. Next.js 프로젝트 초기화
2. 관리자 대시보드
3. 신규 입사자 대시보드
4. 캘린더 뷰

### Phase 4: 인프라 구성

1. Dockerfile 작성
2. docker-compose.yml 작성
3. nginx 설정
4. GCP 배포

---

## 8. 제약사항 (Constraints)

### 하지 말 것 (Don't)

- **GraphQL, tRPC 사용 금지** → REST API만 사용
- **NestJS 사용 금지** → Express로 충분
- **MongoDB 사용 금지** → PostgreSQL만 사용
- **WebSocket 사용 금지** → 실시간 요구사항 없음
- **Microservices 금지** → 모놀리스로 시작
- **화상 통화 기능 구현 금지** → 외부 도구 사용
- **과도한 추상화 금지** → 명시적 코드 선호

### 필수 (Must)

- **Invitation 기반 회원가입** 필수 (공개 회원가입 불가)
- **구글 OAuth 로그인** 필수 (초대 확인 후 인증)
- **TypeScript strict mode** 필수
- **입사일 기준 상대 시간** 설계 필수
- **슬랙을 1차 인터페이스**로 사용
- **이벤트 기반 설계** 원칙 준수
- **컨테이너 기반 배포** (Docker)

---

## 9. 페르소나 참조 (Persona Reference)

코드 구현 시 다음 페르소나 문서를 참조하세요:

### Manager (관리자)

- 파일: `persona/manager.persona.md`
- 주요 니즈: 관측 가능성, 반복 가능성, 자동화
- 기대: 진척률 대시보드, 문제 조기 인지, 설명 없는 실행

### User (신규 입사자)

- 파일: `persona/user.persona.md`
- 주요 니즈: 명확성, 안정감, 기억 부담 제거
- 기대: 오늘 할 일 명확, 슬랙 중심 접근, 진행 상황 가시성

**UI/UX 결정 시 이 페르소나들의 목적과 기대사항을 우선시하세요.**

---

## 10. 개발 환경 (Development Setup)

### 로컬 개발

```bash
# 프론트엔드
cd frontend
pnpm install
pnpm dev  # localhost:3000

# 백엔드
cd backend
pnpm install
pnpm dev  # localhost:4000
```

### Docker로 통합 실행

```bash
# 루트에서
docker-compose up
```

### 구조

```
ontheboard/
├─ frontend/          # Next.js
├─ backend/           # Express
├─ nginx/             # nginx 설정
├─ docker-compose.yml
├─ CLAUDE.md
├─ PURPOSE.md
├─ MVP.md
├─ STACK.md
├─ SCHEMA.md (예정)
├─ API.md (예정)
└─ persona/
   ├─ manager.persona.md
   └─ user.persona.md
```

---

## 11. 다음 작업 (Next Steps)

### 즉시 작업 가능

1. **SCHEMA.md 작성** ← 지금 이것부터
   - users, schedules, onboarding_instances, events, event_results, quizzes, quiz_bank 테이블 정의
2. **API.md 작성**
   - 엔드포인트 목록
   - 요청/응답 구조

### 이후 작업

3. 백엔드 프로젝트 초기화
4. 프론트엔드 프로젝트 초기화
5. Docker 설정

---

## 12. 코드 생성 가이드 (Code Generation Guide)

### AI가 코드를 생성할 때

**1) 컨텍스트 수집**

- CLAUDE.md (이 문서) 먼저 읽기
- 관련 문서들 참조 (PURPOSE.md, MVP.md, STACK.md)
- 페르소나 문서 확인

**2) 구현 전 확인**

- MVP 검증 기준에 부합하는가?
- 제약사항 위반은 없는가?
- 개발 원칙을 따르는가?

**3) 코드 스타일**

- TypeScript strict mode
- ESLint + Prettier 준수
- 명시적 > 암묵적
- 주석은 "왜"에 집중

**4) 테스트 고려**

- 스케줄링 로직은 테스트 필수
- BullMQ 작업은 테스트 필수
- API 엔드포인트는 선택적

---

## 13. 참고사항 (Notes)

### 슬랙 연동

- 알람은 DM으로 전송
- Block Kit UI 사용
- 버튼으로 완료 트리거 제공

### 스케줄링

- BullMQ의 delay 사용 (입사일 +N일)
- 매일 아침 9시 요약은 cron 사용
- 실패 시 재시도 로직 필수

### 로깅

- @google-cloud/logging 사용
- 구조화된 로그 (JSON)
- 에러 레벨 명확히

### 보안

- 환경 변수로 민감 정보 관리
- 슬랙 토큰은 절대 하드코딩 금지
- nginx에서 rate limiting

---

**이 문서는 AI 에이전트가 ontheboard를 구현하기 위한 단일 진입점입니다.**

**의문이 생기면 이 문서를 다시 읽고, 관련 문서들을 참조하세요.**
