-- user_invitations: 초대된 사용자 목록

CREATE TABLE user_invitations (
  -- 초대 이메일 (Primary Key)
  email VARCHAR(255) PRIMARY KEY,
  
  -- 조직 (멀티테넌시)
  organization_id UUID REFERENCES organizations(id),  -- STAFF 초대는 NULL
  
  -- 초대 시 부여될 역할
  role VARCHAR(50) NOT NULL DEFAULT 'USER' CHECK (role IN ('STAFF', 'MANAGER', 'USER')),
  
  -- 초대 상태
  status VARCHAR(50) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'ACCEPTED', 'EXPIRED')),
  
  -- 초대한 관리자
  invited_by UUID REFERENCES users(id),
  
  -- 초대 시간
  invited_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- 만료 시간 (선택적, NULL이면 무제한)
  expires_at TIMESTAMP WITH TIME ZONE,
  
  -- 가입 완료 시간
  joined_at TIMESTAMP WITH TIME ZONE,
  
  -- 메모 (예: 입사 예정일, 직무 등)
  notes TEXT
);

-- 인덱스
CREATE INDEX idx_invitations_organization_id ON user_invitations(organization_id);
CREATE INDEX idx_invitations_invited_by ON user_invitations(invited_by);
CREATE INDEX idx_invitations_joined_at ON user_invitations(joined_at);
CREATE INDEX idx_invitations_status ON user_invitations(status, organization_id);

-- 제약 조건: STAFF 초대는 organization_id가 NULL, MANAGER/USER 초대는 NOT NULL
ALTER TABLE user_invitations ADD CONSTRAINT check_invitation_organization_by_role
  CHECK (
    (role = 'STAFF' AND organization_id IS NULL) OR
    (role IN ('MANAGER', 'USER') AND organization_id IS NOT NULL)
  );

-- 주석
COMMENT ON TABLE user_invitations IS '초대된 사용자 목록 (가입 전 사전 등록, 조직별 격리)';
COMMENT ON COLUMN user_invitations.email IS '초대할 이메일 주소';
COMMENT ON COLUMN user_invitations.organization_id IS '소속 조직 (STAFF 초대는 NULL, MANAGER/USER 초대는 필수)';
COMMENT ON COLUMN user_invitations.role IS '가입 시 부여될 역할 (기본값: USER, STAFF/MANAGER/USER 가능)';
COMMENT ON COLUMN user_invitations.status IS '초대 상태 (PENDING: 대기중, ACCEPTED: 수락됨, EXPIRED: 만료됨)';
COMMENT ON COLUMN user_invitations.invited_by IS '초대를 보낸 관리자 ID (STAFF 초대는 NULL 가능)';
COMMENT ON COLUMN user_invitations.expires_at IS '초대 만료 시간 (NULL이면 무제한)';
COMMENT ON COLUMN user_invitations.joined_at IS '실제 가입 완료 시간 (NULL이면 미가입)';
COMMENT ON COLUMN user_invitations.notes IS '메모 (입사일, 직무, 팀 등)';
