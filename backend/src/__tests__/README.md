# Backend Test Strategy

## TDD Philosophy

이 테스트는 **Test-Driven Development (TDD)** 철학에 따라 작성되었습니다:

1. **Red**: 실패하는 테스트를 먼저 작성
2. **Green**: 테스트를 통과하는 최소한의 코드 작성
3. **Refactor**: 코드를 개선하면서 테스트는 계속 통과

## Test Structure

### Unit Tests (단위 테스트)

- **Services**: 비즈니스 로직 단위 테스트
- **Middleware**: 인증, 권한, 조직 필터링 로직
- **Utils**: JWT, 유틸리티 함수

### Integration Tests (통합 테스트)

- **API Routes**: 실제 HTTP 요청/응답 테스트
- **Database**: DB 통합 테스트

### E2E Tests (End-to-End)

- **User Flows**: 실제 사용자 시나리오

## Multi-Tenant Testing

모든 테스트는 **multi-tenant architecture**를 고려합니다:

```typescript
// Organization isolation을 테스트
test('should only return data for user organization', async () => {
  // Organization A user should not see Organization B data
});

// Permission checks
test('STAFF should access all organizations', async () => {
  // STAFF role can see cross-organization data
});

test('MANAGER should only access own organization', async () => {
  // MANAGER role is limited to their organization
});
```

## Test Organization

```
__tests__/
├── unit/
│   ├── services/          # Service layer 단위 테스트
│   ├── middleware/        # Middleware 단위 테스트
│   └── utils/             # Utility 단위 테스트
├── integration/
│   ├── routes/            # API route 통합 테스트
│   │   ├── auth/          # Authentication routes
│   │   ├── backoffice/    # STAFF admin routes
│   │   └── app/           # MANAGER/USER routes
│   └── database/          # Database 통합 테스트
└── helpers/
    ├── setup.ts           # Test setup & teardown
    ├── fixtures.ts        # Test data fixtures
    └── db.ts              # DB test helpers
```

## Test Principles

1. **Isolation**: 각 테스트는 독립적이어야 함
2. **Fast**: 빠른 실행 속도
3. **Repeatable**: 언제든 같은 결과
4. **Organization-Aware**: 모든 테스트는 organization_id를 고려
5. **Role-Based**: 권한 기반 접근 제어 테스트

## Running Tests

```bash
# 전체 테스트
npm test

# Watch mode
npm test -- --watch

# Coverage
npm test -- --coverage

# 특정 파일만
npm test services/userService

# Integration tests only
npm test integration/
```
