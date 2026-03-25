-- schedules: 온보딩 스케줄 템플릿

CREATE TABLE schedules (
  -- 기본 식별자
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- 조직 (멀티테넌시)
  organization_id UUID NOT NULL REFERENCES organizations(id),
  
  -- 스케줄 정보
  name VARCHAR(255) NOT NULL,               -- 스케줄 이름 (예: "개발자 온보딩")
  description TEXT,                         -- 설명
  
  -- 활성화 여부
  is_active BOOLEAN DEFAULT true,           -- false면 새로 배정 불가
  
  -- 생성자
  created_by UUID REFERENCES users(id),     -- 생성한 관리자
  
  -- 메타데이터
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  deleted_at TIMESTAMP WITH TIME ZONE
);

-- 인덱스
CREATE INDEX idx_schedules_organization_id ON schedules(organization_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_schedules_is_active ON schedules(is_active, organization_id) WHERE deleted_at IS NULL;

-- 주석
COMMENT ON TABLE schedules IS '온보딩 스케줄 템플릿 (재사용 가능, 조직별 격리)';
COMMENT ON COLUMN schedules.organization_id IS '소속 조직 (데이터 격리)';
COMMENT ON COLUMN schedules.is_active IS '활성화 여부 (false면 새로 배정 불가)';
