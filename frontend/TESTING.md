# Frontend Testing Strategy

OnTheBoard 백오피스 프론트엔드 테스트 전략 및 가이드

## 🎯 테스트 철학

백오피스는 Manager가 사용하는 **데이터 무결성이 중요한 관리 도구**입니다. 따라서:

1. **정확성 우선**: 잘못된 데이터 표시나 작업은 직원들의 온보딩에 직접 영향
2. **신뢰성**: 스케줄/이벤트 CRUD 작업이 확실하게 동작해야 함
3. **효율성**: 테스트는 빠르고 유지보수 가능해야 함
4. **실용성**: 100% 커버리지보다 핵심 기능의 견고함

---

## 📊 테스트 피라미드

```
          /\
         /  \        E2E Tests (10%)
        /____\       - 핵심 사용자 플로우
       /      \      - 스케줄 생성 → 이벤트 추가 → 초대
      /  통합   \
     /  Tests   \    Integration Tests (30%)
    /   (30%)    \   - API 통신 흐름
   /______________\  - 상태 관리 + UI 통합
  /                \
 /   Unit Tests     \ Unit Tests (60%)
/      (60%)         \ - 컴포넌트 로직
\____________________/ - Hooks, 유틸리티
```

---

## 🧪 테스트 레벨

### 1. Unit Tests (60%)

**대상**: 개별 컴포넌트, hooks, 유틸리티 함수

**도구**: Jest + React Testing Library

**테스트할 것들**:

- ✅ UI 컴포넌트 렌더링
- ✅ Props 처리
- ✅ 조건부 렌더링
- ✅ 이벤트 핸들러
- ✅ Custom hooks 로직
- ✅ 폼 유효성 검사
- ✅ 날짜/시간 포맷팅 함수

**예시**:

```typescript
// Button.test.tsx
describe('Button', () => {
  it('renders with correct variant styles', () => {
    const { container } = render(<Button variant="primary">Click</Button>);
    expect(container.firstChild).toHaveClass('bg-blue-600');
  });

  it('shows loading state', () => {
    render(<Button isLoading>Click</Button>);
    expect(screen.getByText('Loading...')).toBeInTheDocument();
  });

  it('calls onClick when clicked', () => {
    const handleClick = jest.fn();
    render(<Button onClick={handleClick}>Click</Button>);
    fireEvent.click(screen.getByText('Click'));
    expect(handleClick).toHaveBeenCalledTimes(1);
  });
});

// CalendarView.test.tsx
describe('CalendarView', () => {
  it('groups events by days_offset correctly', () => {
    const events = [
      { id: '1', days_offset: 0, title: 'Day 0 Event' },
      { id: '2', days_offset: 0, title: 'Another Day 0' },
      { id: '3', days_offset: 7, title: 'Week 1 Event' },
    ];
    render(<CalendarView events={events} />);

    // Day 0에 2개 이벤트 표시되는지 확인
    const day0Cell = screen.getByText('Day 0').closest('div');
    expect(within(day0Cell).getAllByRole('text')).toHaveLength(2);
  });
});
```

### 2. Integration Tests (30%)

**대상**: 여러 컴포넌트 + API 통신 + 상태 관리

**도구**: Jest + React Testing Library + MSW (Mock Service Worker)

**테스트할 것들**:

- ✅ API 호출 → 데이터 표시 플로우
- ✅ 폼 제출 → API 전송 → 성공/에러 처리
- ✅ CRUD 작업 전체 플로우
- ✅ 에러 핸들링 (네트워크 에러, 400/500 응답)
- ✅ 로딩 상태 관리
- ✅ 인증 흐름

**예시**:

```typescript
// schedules.integration.test.tsx
describe('Schedule Management Flow', () => {
  beforeEach(() => {
    // MSW로 API 모킹
    server.use(
      rest.get('/api/schedules', (req, res, ctx) => {
        return res(ctx.json({
          data: [
            { id: '1', name: 'Engineering Onboarding', is_active: true }
          ]
        }));
      })
    );
  });

  it('loads and displays schedules', async () => {
    render(<SchedulesPage />);

    // 로딩 표시
    expect(screen.getByText(/loading/i)).toBeInTheDocument();

    // 데이터 로드 후 표시
    await waitFor(() => {
      expect(screen.getByText('Engineering Onboarding')).toBeInTheDocument();
    });
  });

  it('creates new schedule successfully', async () => {
    server.use(
      rest.post('/api/schedules', (req, res, ctx) => {
        return res(ctx.json({
          data: { id: '2', name: 'Sales Onboarding', is_active: true }
        }));
      })
    );

    render(<SchedulesPage />);

    // 생성 버튼 클릭
    fireEvent.click(screen.getByText('New Schedule'));

    // 폼 입력
    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: 'Sales Onboarding' }
    });

    // 제출
    fireEvent.click(screen.getByText('Create'));

    // 성공 메시지 확인
    await waitFor(() => {
      expect(screen.getByText(/created successfully/i)).toBeInTheDocument();
    });
  });

  it('handles API error gracefully', async () => {
    server.use(
      rest.post('/api/schedules', (req, res, ctx) => {
        return res(ctx.status(500), ctx.json({ message: 'Server error' }));
      })
    );

    render(<SchedulesPage />);

    fireEvent.click(screen.getByText('New Schedule'));
    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: 'Test' }
    });
    fireEvent.click(screen.getByText('Create'));

    // 에러 메시지 표시
    await waitFor(() => {
      expect(screen.getByText(/failed/i)).toBeInTheDocument();
    });
  });
});
```

### 3. E2E Tests (10%)

**대상**: 핵심 사용자 시나리오 전체

**도구**: Playwright (추천) or Cypress

**테스트할 것들**:

- ✅ 로그인 → 대시보드 접근
- ✅ 스케줄 생성 → 이벤트 추가 → 저장
- ✅ 사용자 초대 플로우
- ✅ 캘린더에서 이벤트 확인
- ✅ 스케줄 활성화/비활성화

**예시**:

```typescript
// e2e/schedule-creation.spec.ts
import { test, expect } from '@playwright/test';

test.describe('Schedule Creation Flow', () => {
  test('manager can create schedule and add events', async ({ page }) => {
    // 로그인
    await page.goto('/login');
    await page.click('text=Sign in with Google');
    // ... OAuth 모킹 또는 테스트 계정 사용

    // 대시보드 도착 확인
    await expect(page).toHaveURL('/dashboard');

    // 스케줄 페이지로 이동
    await page.click('text=Schedules');
    await expect(page).toHaveURL('/schedules');

    // 새 스케줄 생성
    await page.click('text=New Schedule');
    await page.fill('input[name="name"]', 'E2E Test Schedule');
    await page.fill('textarea[name="description"]', 'Created by E2E test');
    await page.click('button:has-text("Create")');

    // 생성 확인
    await expect(page.locator('text=E2E Test Schedule')).toBeVisible();

    // 이벤트 추가
    await page.click('text=Manage Events');
    await page.click('text=Add Event');
    await page.fill('input[name="title"]', 'First Day Task');
    await page.selectOption('select[name="type"]', 'TASK');
    await page.fill('input[name="days_offset"]', '0');
    await page.click('button:has-text("Create")');

    // 이벤트 생성 확인
    await expect(page.locator('text=First Day Task')).toBeVisible();

    // 캘린더에서도 확인
    await page.click('text=Calendar');
    await expect(page.locator('text=First Day Task')).toBeVisible();
  });
});
```

---

## 🎯 핵심 테스트 시나리오

### Priority 1: 반드시 테스트 (Critical Path)

1. **인증 흐름**
   - 로그인 → 대시보드 리디렉션
   - 미인증 시 로그인 페이지 리디렉션
   - 토큰 만료 처리

2. **스케줄 CRUD**
   - 생성, 수정, 삭제
   - 활성화/비활성화 토글
   - 유효성 검사 (빈 이름 등)

3. **이벤트 CRUD**
   - 이벤트 추가/수정/삭제
   - Days offset 유효성
   - 시간 포맷 검증

4. **대시보드 데이터 표시**
   - 통계 정확성
   - 사용자 진행률 테이블
   - 진행률 계산 정확성

### Priority 2: 중요 (Important)

5. **사용자 초대**
   - 이메일 유효성 검사
   - 역할 선택
   - 초대 성공/실패 처리

6. **캘린더 시각화**
   - 이벤트 그룹핑 (days_offset)
   - 타임라인 정렬
   - 날짜 계산

7. **에러 핸들링**
   - API 에러 표시
   - 네트워크 장애 처리
   - 폼 유효성 에러

### Priority 3: 필요시 (Nice to Have)

8. **UI 상호작용**
   - 모달 열기/닫기
   - 폼 리셋
   - 정렬/필터링

---

## 🛠️ 테스트 설정

### Jest 설정

```javascript
// jest.config.js
module.exports = {
  testEnvironment: 'jsdom',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    '\\.(css|less|scss|sass)$': 'identity-obj-proxy',
  },
  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    '!src/**/*.d.ts',
    '!src/**/*.stories.tsx',
    '!src/app/layout.tsx',
    '!src/app/providers.tsx',
  ],
  coverageThresholds: {
    global: {
      statements: 70,
      branches: 60,
      functions: 70,
      lines: 70,
    },
  },
};
```

### Jest Setup

```javascript
// jest.setup.js
import '@testing-library/jest-dom';

// Mock Next.js router
jest.mock('next/navigation', () => ({
  useRouter() {
    return {
      push: jest.fn(),
      replace: jest.fn(),
      prefetch: jest.fn(),
    };
  },
  usePathname() {
    return '/';
  },
}));

// Mock window.matchMedia
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: jest.fn().mockImplementation((query) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: jest.fn(),
    removeListener: jest.fn(),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  })),
});
```

### MSW Setup (API 모킹)

```typescript
// src/__tests__/mocks/server.ts
import { setupServer } from 'msw/node';
import { handlers } from './handlers';

export const server = setupServer(...handlers);

// jest.setup.js에 추가
beforeAll(() => server.listen());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());
```

```typescript
// src/__tests__/mocks/handlers.ts
import { rest } from 'msw';

export const handlers = [
  rest.get('/api/schedules', (req, res, ctx) => {
    return res(
      ctx.json({
        data: [{ id: '1', name: 'Test Schedule', is_active: true }],
      })
    );
  }),

  rest.post('/api/schedules', (req, res, ctx) => {
    return res(
      ctx.json({
        data: { id: '2', ...req.body },
      })
    );
  }),

  // ... 기타 엔드포인트
];
```

---

## 📝 테스트 작성 가이드

### 1. 컴포넌트 테스트 패턴

```typescript
describe('ComponentName', () => {
  // 기본 렌더링
  it('renders without crashing', () => {
    render(<Component />);
  });

  // Props 테스트
  it('displays correct content based on props', () => {
    render(<Component title="Test" />);
    expect(screen.getByText('Test')).toBeInTheDocument();
  });

  // 조건부 렌더링
  it('shows error message when error prop is provided', () => {
    render(<Component error="Error occurred" />);
    expect(screen.getByText('Error occurred')).toBeInTheDocument();
  });

  // 사용자 상호작용
  it('calls callback when button is clicked', () => {
    const handleClick = jest.fn();
    render(<Component onClick={handleClick} />);
    fireEvent.click(screen.getByRole('button'));
    expect(handleClick).toHaveBeenCalled();
  });

  // 비동기 동작
  it('loads data and displays it', async () => {
    render(<Component />);
    await waitFor(() => {
      expect(screen.getByText('Loaded Data')).toBeInTheDocument();
    });
  });
});
```

### 2. Hooks 테스트 패턴

```typescript
import { renderHook, waitFor } from '@testing-library/react';

describe('useSchedules', () => {
  it('fetches schedules on mount', async () => {
    const { result } = renderHook(() => useSchedules());

    expect(result.current.isLoading).toBe(true);

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
      expect(result.current.data).toHaveLength(1);
    });
  });
});
```

### 3. 폼 테스트 패턴

```typescript
describe('ScheduleForm', () => {
  it('validates required fields', async () => {
    render(<ScheduleForm />);

    // 빈 폼 제출
    fireEvent.click(screen.getByText('Submit'));

    // 에러 메시지 표시
    expect(await screen.findByText('Name is required')).toBeInTheDocument();
  });

  it('submits form with correct data', async () => {
    const onSubmit = jest.fn();
    render(<ScheduleForm onSubmit={onSubmit} />);

    // 입력
    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: 'New Schedule' },
    });

    // 제출
    fireEvent.click(screen.getByText('Submit'));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith({
        name: 'New Schedule',
      });
    });
  });
});
```

---

## 🎯 커버리지 목표

```
File                  | % Stmts | % Branch | % Funcs | % Lines
----------------------|---------|----------|---------|--------
All files             |   75    |    65    |   75    |   75
 Components           |   80    |    70    |   80    |   80
 Pages                |   70    |    60    |   70    |   70
 Hooks                |   85    |    75    |   85    |   85
 Utils                |   90    |    85    |   90    |   90
```

**중점**:

- Utils/Hooks: 높은 커버리지 (90%+)
- Components: 중간 커버리지 (80%+)
- Pages: 통합 테스트로 커버 (70%+)

---

## 🚀 실행 명령어

```bash
# 전체 테스트 실행
npm test

# Watch 모드
npm run test:watch

# 커버리지 리포트
npm run test:coverage

# 특정 파일만
npm test Button.test

# E2E 테스트
npx playwright test

# E2E UI 모드
npx playwright test --ui
```

---

## 📊 CI/CD 통합

```yaml
# .github/workflows/test.yml
name: Frontend Tests

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'

      - name: Install dependencies
        run: npm ci

      - name: Run unit tests
        run: npm test -- --coverage

      - name: Upload coverage
        uses: codecov/codecov-action@v3

      - name: Run E2E tests
        run: npx playwright test
```

---

## 🎓 테스트 작성 체크리스트

새 기능 추가 시:

- [ ] 컴포넌트 기본 렌더링 테스트
- [ ] Props 변경에 따른 렌더링 테스트
- [ ] 사용자 이벤트 핸들러 테스트
- [ ] 에러 상태 테스트
- [ ] 로딩 상태 테스트
- [ ] API 통신 성공/실패 케이스
- [ ] 폼 유효성 검사
- [ ] 핵심 플로우 E2E 테스트 (필요시)

---

## 🔍 테스트 안티패턴

**❌ 피해야 할 것들**:

1. **구현 세부사항 테스트**

```typescript
// Bad
expect(component.state.count).toBe(1);

// Good - 사용자가 보는 것 테스트
expect(screen.getByText('Count: 1')).toBeInTheDocument();
```

2. **과도한 스냅샷 테스트**

```typescript
// Bad - 스타일 변경마다 업데이트 필요
expect(container).toMatchSnapshot();

// Good - 특정 요소만
expect(screen.getByRole('heading')).toHaveTextContent('Dashboard');
```

3. **테스트 간 의존성**

```typescript
// Bad
let scheduleId;
it('creates schedule', () => {
  scheduleId = createSchedule();
});
it('edits schedule', () => {
  editSchedule(scheduleId); // 이전 테스트에 의존
});

// Good - 각 테스트 독립적
it('edits schedule', () => {
  const scheduleId = createSchedule();
  editSchedule(scheduleId);
});
```

---

## 📚 참고 자료

- [Testing Library 공식 문서](https://testing-library.com/)
- [Jest 공식 문서](https://jestjs.io/)
- [Playwright 공식 문서](https://playwright.dev/)
- [MSW 공식 문서](https://mswjs.io/)

---

## 🎯 요약

**OnTheBoard 프론트엔드 테스트 전략**:

1. **Unit Tests (60%)**: 컴포넌트, hooks, 유틸리티
2. **Integration Tests (30%)**: API 통신 + UI 흐름
3. **E2E Tests (10%)**: 핵심 사용자 시나리오

**핵심 원칙**:

- ✅ 사용자 관점에서 테스트
- ✅ 구현이 아닌 동작 테스트
- ✅ 실패 시 명확한 에러 메시지
- ✅ 빠른 피드백 루프

**우선순위**:

1. 스케줄/이벤트 CRUD (데이터 무결성)
2. 대시보드 통계 정확성
3. 에러 핸들링
4. UI 상호작용
