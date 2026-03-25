-- organizations: 클라이언트 회사 (멀티테넌시)

CREATE TABLE organizations (
  -- 기본 식별자
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- 조직 정보
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(100) UNIQUE NOT NULL,              -- URL용 고유 식별자
  description TEXT,
  logo_url TEXT,                                  -- 조직 로고 URL
  
  -- 계약 정보
  contract_start_date DATE,
  contract_end_date DATE,
  is_active BOOLEAN DEFAULT TRUE NOT NULL,
  
  -- 설정 (JSONB)
  settings JSONB DEFAULT '{}'::JSONB,
  -- settings 예시:
  -- {
  --   "slack_workspace_id": "T01234567",
  --   "slack_bot_token": "xoxb-...",
  --   "branding": {
  --     "primary_color": "#0066cc",
  --     "logo_url": "https://..."
  --   },
  --   "features": {
  --     "slack_integration": true,
  --     "custom_branding": false
  --   }
  -- }
  
  -- 메타데이터
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  deleted_at TIMESTAMP WITH TIME ZONE             -- 소프트 삭제
);

-- 인덱스
CREATE INDEX idx_organizations_slug ON organizations(slug) WHERE deleted_at IS NULL;
CREATE INDEX idx_organizations_is_active ON organizations(is_active) WHERE deleted_at IS NULL;
CREATE INDEX idx_organizations_contract_end_date ON organizations(contract_end_date) WHERE is_active = TRUE AND deleted_at IS NULL;

-- 주석
COMMENT ON TABLE organizations IS '클라이언트 회사 (멀티테넌트 조직)';
COMMENT ON COLUMN organizations.slug IS 'URL용 고유 식별자 (예: acme-corp)';
COMMENT ON COLUMN organizations.contract_start_date IS '계약 시작일';
COMMENT ON COLUMN organizations.contract_end_date IS '계약 종료일';
COMMENT ON COLUMN organizations.is_active IS '조직 활성화 상태 (비활성시 로그인 차단)';
COMMENT ON COLUMN organizations.settings IS '조직별 설정 (슬랙 연동, 브랜딩 등)';
COMMENT ON COLUMN organizations.deleted_at IS 'NULL이 아니면 삭제된 조직';

-- 업데이트 트리거
CREATE OR REPLACE FUNCTION update_organizations_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER organizations_updated_at_trigger
  BEFORE UPDATE ON organizations
  FOR EACH ROW
  EXECUTE FUNCTION update_organizations_updated_at();
