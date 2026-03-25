-- slack_notifications: 슬랙 알림 발송 기록

CREATE TABLE slack_notifications (
  -- 기본 식별자
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- 대상 사용자
  user_id UUID NOT NULL REFERENCES users(id),
  
  -- 연관된 이벤트 결과 (선택적)
  event_result_id UUID REFERENCES event_results(id),
  
  -- 알림 타입
  -- EVENT_REMINDER: 이벤트 리마인더
  -- DAILY_SUMMARY: 일일 요약
  -- OVERDUE_ALERT: 지연 알림
  notification_type VARCHAR(50) NOT NULL CHECK (
    notification_type IN ('EVENT_REMINDER', 'DAILY_SUMMARY', 'OVERDUE_ALERT')
  ),
  
  -- 알림 내용
  message_text TEXT NOT NULL,               -- 전송된 메시지 내용
  
  -- 발송 상태: PENDING (대기) / SENT (전송완료) / FAILED (실패)
  status VARCHAR(50) NOT NULL DEFAULT 'PENDING' CHECK (
    status IN ('PENDING', 'SENT', 'FAILED')
  ),
  
  -- 발송 시간
  sent_at TIMESTAMP WITH TIME ZONE,
  
  -- 슬랙 응답 정보
  slack_message_ts VARCHAR(255),            -- 슬랙 메시지 타임스탬프 (업데이트/삭제 시 필요)
  slack_channel_id VARCHAR(255),            -- 슬랙 채널 ID (DM 채널)
  
  -- 에러 정보
  error_message TEXT,                       -- 실패 시 에러 메시지
  
  -- 메타데이터
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 주석
COMMENT ON TABLE slack_notifications IS '슬랙 알림 발송 기록';
COMMENT ON COLUMN slack_notifications.notification_type IS 'EVENT_REMINDER: 이벤트 알림, DAILY_SUMMARY: 일일 요약, OVERDUE_ALERT: 지연 알림';
COMMENT ON COLUMN slack_notifications.status IS 'PENDING: 대기, SENT: 전송완료, FAILED: 실패';
COMMENT ON COLUMN slack_notifications.slack_message_ts IS '슬랙 메시지 타임스탬프 (메시지 수정/삭제 시 필요)';
