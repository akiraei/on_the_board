-- event_results: 이벤트 완료 기록

CREATE TABLE event_results (
  -- 기본 식별자
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- 소속 온보딩 인스턴스
  onboarding_instance_id UUID NOT NULL REFERENCES onboarding_instances(id),
  
  -- 대응하는 이벤트
  event_id UUID NOT NULL REFERENCES events(id),
  
  -- 완료 상태: PENDING (대기) / COMPLETED (완료) / SKIPPED (건너뜀) / FAILED (실패)
  status VARCHAR(50) NOT NULL DEFAULT 'PENDING' CHECK (
    status IN ('PENDING', 'COMPLETED', 'SKIPPED', 'FAILED')
  ),
  
  -- 완료 시간
  completed_at TIMESTAMP WITH TIME ZONE,
  
  -- 이벤트 결과 데이터 (타입별 유연한 구조)
  -- QUIZ: {"score": 8, "total": 10, "responses": {"q1": "A", "q2": "B"}}
  -- MEETING: {"notes": "text", "attended": true}
  -- TASK: {"submission": "text", "submission_url": "url"}
  result_data JSONB,
  
  -- 알람 기록
  reminder_sent_at TIMESTAMP WITH TIME ZONE, -- 리마인더 발송 시간
  
  -- 메타데이터
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 유니크 제약: 같은 온보딩 인스턴스에서 같은 이벤트는 한 번만
CREATE UNIQUE INDEX idx_event_results_unique ON event_results(
  onboarding_instance_id, event_id
);

-- 주석
COMMENT ON TABLE event_results IS '이벤트 완료 기록';
COMMENT ON COLUMN event_results.status IS 'PENDING: 대기, COMPLETED: 완료, SKIPPED: 건너뜀, FAILED: 실패';
COMMENT ON COLUMN event_results.result_data IS '이벤트 결과 데이터 (JSONB): QUIZ-{score,total,responses}, MEETING-{notes,attended}, TASK-{submission,submission_url}';
COMMENT ON COLUMN event_results.reminder_sent_at IS '리마인더 발송 시간 (NULL이면 미발송)';
