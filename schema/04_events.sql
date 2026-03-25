-- events: 온보딩 이벤트 (퀴즈, 미팅, 과제)

CREATE TABLE events (
  -- 기본 식별자
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- 소속 스케줄
  schedule_id UUID NOT NULL REFERENCES schedules(id),
  
  -- 이벤트 정보
  title VARCHAR(255) NOT NULL,              -- 이벤트 제목
  description TEXT,                         -- 설명
  
  -- 이벤트 타입: QUIZ (퀴즈) / MEETING (미팅) / TASK (과제)
  type VARCHAR(50) NOT NULL CHECK (type IN ('QUIZ', 'MEETING', 'TASK')),
  
  -- 시간 설정 (상대 시간)
  days_offset INTEGER NOT NULL,             -- 입사일 +N일 (0 = 입사 당일)
  time_of_day TIME,                         -- 당일 몇 시에 (예: 09:00, 14:00)
  duration_minutes INTEGER,                 -- 소요 시간 (분)
  
  -- 이벤트 메타데이터 (타입별 유연한 구조)
  -- QUIZ: {"quiz_id": "uuid"}
  -- MEETING: {"agenda": "text", "attendees": ["email1", "email2"]}
  -- TASK: {"instructions": "text", "submission_required": true}
  metadata JSONB,
  
  -- 알람 설정
  send_reminder BOOLEAN DEFAULT true,       -- 리마인더 전송 여부
  reminder_hours_before INTEGER DEFAULT 24, -- 몇 시간 전에 알림 (기본 24시간)
  
  -- 순서 (같은 날짜에 여러 이벤트가 있을 때)
  order_index INTEGER DEFAULT 0,
  
  -- 메타데이터
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  deleted_at TIMESTAMP WITH TIME ZONE
);

-- 주석
COMMENT ON TABLE events IS '온보딩 이벤트 (퀴즈, 미팅, 과제)';
COMMENT ON COLUMN events.type IS 'QUIZ: 퀴즈, MEETING: 미팅, TASK: 과제';
COMMENT ON COLUMN events.metadata IS '타입별 메타데이터 (JSONB): QUIZ-{question_ids:["q1","q2"]}, MEETING-{agenda,attendees}, TASK-{instructions,submission_required}';
COMMENT ON COLUMN events.days_offset IS '입사일 기준 +N일 (0 = 입사 당일, 1 = 입사 +1일)';
COMMENT ON COLUMN events.time_of_day IS '당일 몇 시에 실행할지 (NULL이면 아무 때나)';
COMMENT ON COLUMN events.order_index IS '같은 날짜 내 정렬 순서';
