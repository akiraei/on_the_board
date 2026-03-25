# E2E Tests

Playwright를 사용한 End-to-End 테스트입니다.

## 실행 방법

```bash
# 일반 실행
npm test

# UI 모드로 실행 (권장)
npm run test:ui

# 헤드리스가 아닌 브라우저로 실행
npm run test:headed

# 디버그 모드
npm run test:debug

# 특정 테스트 파일만 실행
npm test e2e/auth.spec.ts

# 리포트 확인
npm run test:report
```

## 테스트 구조

- `auth.spec.ts` - 로그인/로그아웃 플로우
- `schedules.spec.ts` - 스케줄 관리 (CRUD)
- `events.spec.ts` - 이벤트 관리 (CRUD)
- `onboarding.spec.ts` - 직원 온보딩 플로우
- `dashboard.spec.ts` - 대시보드 기능
- `navigation.spec.ts` - 네비게이션 및 권한

## 주의사항

1. 테스트 실행 전에 백엔드 서버가 실행 중이어야 합니다
2. 테스트용 데이터베이스를 사용하는 것을 권장합니다
3. 테스트는 `manager@test.com` / `employee@test.com` 계정을 사용합니다

## CI/CD

GitHub Actions 등에서 실행 시:

```yaml
- name: Install Playwright
  run: npx playwright install --with-deps chromium

- name: Run E2E tests
  run: npm test
  env:
    CI: true
```

## 디버깅

- VS Code에서 Playwright 확장을 설치하면 테스트를 직접 실행하고 디버깅할 수 있습니다
- `test:ui` 명령으로 Playwright UI를 사용하면 테스트를 시각적으로 확인 가능합니다
