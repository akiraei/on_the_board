# ontheboard

**온보딩 실패는 개인의 문제가 아니라 시스템의 결손이다.**

대부분의 조직 온보딩은 사람의 기억과 설명에 의존한다. ontheboard는 그 구조를 바꾼다. 퀴즈·미팅·태스크를 이벤트 기반 스케줄로 자동 실행하고, 슬랙을 1차 인터페이스로 삼아 신규 입사자가 "오늘 무엇을 해야 하는지" 묻지 않아도 되는 시스템을 만든다.

---

## AI Native 개발 방법론

설계 문서를 AI 컨텍스트로 활용하는 방식으로 전체 스택을 구현했다.

```
CLAUDE.md       ← 전체 원칙·도메인·제약사항 정의
PURPOSE.md      ← 존재 이유와 설계 철학
MVP.md          ← 범위 경계 명시
API.md          ← 엔드포인트 스펙
schema/README   ← 데이터베이스 설계
```

문서가 AI의 컨텍스트 윈도우가 된다. 구현 전 원칙을 정의하고, AI와의 협업이 그 원칙 안에서 이루어지도록 설계했다. 백엔드·프론트엔드·인프라·테스트 전 과정을 1인이 이 방식으로 수행했다.

---

## 무엇을 만드는가

신규 입사자는 입사 첫날부터 슬랙 DM을 통해 오늘의 일정을 받는다. 퀴즈를 풀고, 미팅 일정을 확인하고, 태스크를 완료한다. 완료 버튼 하나로 시스템에 기록된다.

관리자는 대시보드에서 진척률과 누락을 실시간으로 관측한다. 온보딩 스케줄은 템플릿으로 재사용된다. 다음 신규 입사자에게는 같은 품질의 온보딩이 자동으로 실행된다.

---

## 핵심 기술 결정

**이벤트 기반 스케줄링**
모든 온보딩 액션(퀴즈, 미팅, 태스크)은 이벤트다. 입사일 기준 상대 시간(+N일)으로 BullMQ delay 큐에 적재되어 자동 실행된다.

**멀티테넌트 SaaS 구조**
여러 클라이언트 조직을 단일 인스턴스에서 운영한다. 조직별 데이터 완전 격리, 조직별 Slack Bot Token으로 독립 워크스페이스 연동.

**Slack을 1차 인터페이스로**
신규 입사자는 앱에 로그인하지 않아도 된다. Slack DM → Block Kit 버튼 → 완료 기록. 앱은 관리자와 심층 작업을 위한 보조 채널이다.

**Invitation 기반 접근 제어**
공개 회원가입 없음. 관리자가 이메일 초대 → Google OAuth 인증. STAFF / MANAGER / USER 3계층 역할 분리.

---

## 기술 스택

| 영역 | 기술 |
|------|------|
| Backend | Node.js 20, Express, TypeScript |
| Frontend | Next.js 15, React 19, Tailwind CSS |
| Landing | Astro 5 |
| Database | PostgreSQL 16, Redis 7 |
| Scheduler | BullMQ |
| Slack | Bolt for JavaScript |
| Infra | Docker, docker-compose, nginx, GCP Compute Engine |
| Test | Jest (유닛 테스트 48개) |
| Shared | @ontheboard/types (서버·클라이언트 타입 통합) |

---

## 프로젝트 구조

```
ontheboard/
├── backend/          # Express API 서버
├── frontend/         # Next.js 앱 (관리자·사용자 대시보드)
├── landing/          # Astro 정적 랜딩 사이트
├── types/            # 공유 타입 패키지
├── schema/           # PostgreSQL 스키마 (SQL)
├── nginx/            # 리버스 프록시 설정
└── docker-compose.yml
```

**도메인 구조**
- `ontheboard.com` — 랜딩 사이트
- `app.ontheboard.com` — 앱 (대시보드, 온보딩 관리)
- `api.ontheboard.com` — RESTful API

---

## 설계 문서

프로젝트의 원칙과 결정 근거는 코드보다 문서에 먼저 존재한다.

- [PURPOSE.md](PURPOSE.md) — 왜 만드는가
- [MVP.md](MVP.md) — 무엇을 만드는가 (포함·제외 기준)
- [STACK.md](STACK.md) — 기술 선택 근거
- [CLAUDE.md](CLAUDE.md) — AI 협업 컨텍스트 가이드
- [schema/README.md](schema/README.md) — 데이터베이스 설계
- [API.md](API.md) — REST API 스펙

---

## 로컬 실행

```bash
# 환경 변수 설정
cp backend/.env.example backend/.env
cp frontend/.env.local.example frontend/.env.local

# Docker로 전체 스택 실행
npm run docker:local

# 접속
# Landing : http://localhost:4321
# App     : http://localhost:3000
# API     : http://localhost:3001
```

개별 실행 및 배포 가이드: [DEPLOYMENT.md](DEPLOYMENT.md)
