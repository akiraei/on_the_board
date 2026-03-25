-- onboarding_instances: 실행 중인 온보딩 (신규 입사자별)

CREATE TABLE onboarding_instances (
  -- 기본 식별자
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- 조직 (멀티테넌시)
  organization_id UUID NOT NULL REFERENCES organizations(id),
  
  -- 사용하는 스케줄
  schedule_id UUID NOT NULL REFERENCES schedules(id),
  
  -- 온보딩 대상자
  user_id UUID NOT NULL REFERENCES users(id),
  
  -- 시작일 (입사일) - 모든 이벤트는 이 날짜 기준 +N일
  start_date DATE NOT NULL,
  
  -- 상태: ACTIVE (진행중) / COMPLETED (완료) / PAUSED (일시정지) / CANCELLED (취소)
  status VARCHAR(50) NOT NULL DEFAULT 'ACTIVE' CHECK (
    status IN ('ACTIVE', 'COMPLETED', 'PAUSED', 'CANCELLED')
  ),
  
  -- 진척률 (0-100%)
  progress_percentage INTEGER DEFAULT 0 CHECK (
    progress_percentage >= 0 AND progress_percentage <= 100
  ),
  
  -- 완료일
  completed_at TIMESTAMP WITH TIME ZONE,
  
  -- 메타데이터
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  deleted_at TIMESTAMP WITH TIME ZONE
);

-- 인덱스
CREATE INDEX idx_onboarding_instances_organization_id ON onboarding_instances(organization_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_onboarding_instances_user_id ON onboarding_instances(user_id, organization_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_onboarding_instances_status ON onboarding_instances(status, organization_id) WHERE deleted_at IS NULL;

-- 주석
COMMENT ON TABLE onboarding_instances IS '실행 중인 온보딩 (신규 입사자별, 조직별 격리)';
COMMENT ON COLUMN onboarding_instances.organization_id IS '소속 조직 (데이터 격리)';
COMMENT ON COLUMN onboarding_instances.start_date IS '입사일 (모든 이벤트는 이 날짜 기준 +N일)';
COMMENT ON COLUMN onboarding_instances.status IS 'ACTIVE: 진행중, COMPLETED: 완료, PAUSED: 일시정지, CANCELLED: 취소';
COMMENT ON COLUMN onboarding_instances.progress_percentage IS '진척률 0-100% (완료된 이벤트 수 / 전체 이벤트 수)';
