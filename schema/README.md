# Schema Documentation

ontheboard — Database Schema

## 개요 (Overview)

ontheboard의 데이터 모델은 **멀티테넌트 기반 이벤트 온보딩**을 표현합니다.

### 핵심 개념

- **Organization**: 클라이언트 회사 (멀티테넌시 루트 엔티티)
- **Schedule**: 재사용 가능한 온보딩 템플릿
- **OnboardingInstance**: 신규 입사자별 실행 중인 온보딩
- **Event**: 시간 기반 온보딩 이벤트 (퀴즈, 미팅, 과제)
- **EventResult**: 이벤트 완료 기록

### 멀티테넌시 설계

- 모든 데이터는 **organization_id**로 완전 격리
- **STAFF** 역할: organization_id = NULL (서비스 운영자)
- **MANAGER/USER** 역할: organization_id = NOT NULL (조직 소속)

### 시간 설계

- 모든 날짜/시간은 **UTC**로 저장
- 상대 시간: `days_offset` (입사일 +N일)
- 표시는 클라이언트에서 로컬 시간으로 변환

---

## 테이블 목록 (Tables)

0. **organizations** - 클라이언트 회사 (멀티테넌트 조직)
1. **users** - 사용자 (스태프 + 관리자 + 신규 입사자)
2. **user_invitations** - 사용자 초대 목록 (가입 전 사전 등록)
3. **schedules** - 온보딩 스케줄 템플릿
4. **questions** - 문제 은행
5. **events** - 온보딩 이벤트 (퀴즈, 미팅, 과제)
6. **onboarding_instances** - 실행 중인 온보딩
7. **event_results** - 이벤트 완료 기록
8. **slack_notifications** - 슬랙 알림 발송 기록

---

## 실행 순서 (Execution Order)

스키마 파일은 번호 순서대로 실행해야 합니다:

```bash
psql -U your_user -d ontheboard -f schema/00_organizations.sql
psql -U your_user -d ontheboard -f schema/01_users.sql
psql -U your_user -d ontheboard -f schema/02_schedules.sql
psql -U your_user -d ontheboard -f schema/03_questions.sql
psql -U your_user -d ontheboard -f schema/04_events.sql
psql -U your_user -d ontheboard -f schema/05_onboarding_instances.sql
psql -U your_user -d ontheboard -f schema/06_event_results.sql
psql -U your_user -d ontheboard -f schema/07_slack_notifications.sql
psql -U your_user -d ontheboard -f schema/08_user_invitations.sql
psql -U your_user -d ontheboard -f schema/seed.sql  # 초기 데이터 생성
```

---

## 관계도 (Entity Relationship)

organizations (클라이언트 회사)
│
├─> users (스태프/관리자/신규입사자)
│ │
│ ├─ creates ──> schedules (온보딩 템플릿)
│ │ │
│ │ └─> events (퀴즈/미팅/과제)
│ │ │
│ │ └─ references ─> questions (문제 은행)
│ │
│ └─ enrolled in ──> onboarding_instances (실행 중인 온보딩)
│ │
│ └─> event_results (완료 기록)
│ │
│ └─> slack_notifications (알림 기록)
│
└─> user_invitations (초대 대기 목록)

- STAFF 사용자는 organization_id = NULL
- 모든 데이터는 organization_id로 완전 격리
  └─> slack_notifications (알림 기록)

````

---

## 마이그레이션 순서 (Migration Order)

테이블 생성은 다음 순서대로 실행해야 합니다 (FK 의존성 순서):

```bash
1. 01_users.sql
2. 02_schedules.sql
3. 03_questions.sql
4. 04_events.sql
5. 05_onboarding_instances.sql
6. 06_event_results.sql
7. 07_slack_notifications.sql
8. 08_user_invitations.sql
````

### 전체 실행

```bash
psql -U postgres -d ontheboard -f 01_users.sql
psql -U postgres -d ontheboard -f 02_schedules.sql
psql -U postgres -d ontheboard -f 03_questions.sql
# ... 나머지
```

또는 한 번에:

```bash
cat *.sql | psql -U postgres -d ontheboard
```

---

## 데이터 무결성 (Data Integrity)

### 제약 조건

- **외래 키**: 모든 관계는 FK로 보장
- **CHECK 제약**: enum 타입은 CHECK로 검증
- **UNIQUE 제약**: 중복 방지
- **소프트 삭제**: deleted_at으로 논리적 삭제

---

## 인덱스 전략 (Index Strategy)

### 조회 패턴

이 프로젝트는 **JOIN을 최소화**하고 애플리케이션 레벨에서 데이터를 조합합니다.

**기본 조회 패턴**

```javascript
// 1. 온보딩 인스턴스 조회
const instance = await query(
  'SELECT * FROM onboarding_instances WHERE user_id = ?'
);

// 2. 이벤트 결과 조회
const results = await query(
  'SELECT * FROM event_results WHERE onboarding_instance_id = ?'
);

// 3. 이벤트 상세 조회 (필요 시)
const eventIds = results.map((r) => r.event_id);
const events = await query('SELECT * FROM events WHERE id = ANY(?)', [
  eventIds,
]);

// 4. 메모리에서 조합
const combined = results.map((r) => ({
  ...r,
  event: events.find((e) => e.id === r.event_id),
}));
```

### 자주 사용되는 단순 쿼리

**오늘의 이벤트 결과**

```sql
SELECT * FROM event_results
WHERE onboarding_instance_id = ?
  AND status = 'PENDING';
```

**지연된 이벤트**

```sql
SELECT * FROM event_results
WHERE status = 'PENDING'
  AND completed_at IS NULL;
```

**진척률 계산**

```sql
SELECT
  COUNT(*) FILTER (WHERE status = 'COMPLETED') * 100.0 / COUNT(*) as progress
FROM event_results
WHERE onboarding_instance_id = ?;
```

---

## 백업 정책 (Backup Policy)

- **일일 자동 백업** (GCP Cloud SQL or 컨테이너 볼륨)
- **트랜잭션 로그** 백업 (point-in-time recovery)
- **보관 기간**: 30일
