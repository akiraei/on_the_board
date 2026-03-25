-- users: 사용자 (관리자 + 신규 입사자 + 스태프)

CREATE TABLE users (
  -- 기본 식별자
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- 조직 (멀티테넌시)
  organization_id UUID REFERENCES organizations(id),  -- STAFF는 NULL, MANAGER/USER는 NOT NULL
  
  -- 사용자 정보
  email VARCHAR(255) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  avatar_url TEXT,                          -- 프로필 사진 URL
  
  -- 구글 OAuth
  google_id VARCHAR(255) UNIQUE NOT NULL,   -- 구글 계정 ID (OAuth sub)
  
  -- 역할: STAFF (서비스 운영자) / MANAGER (관리자) / USER (신규 입사자)
  role VARCHAR(50) NOT NULL DEFAULT 'USER' CHECK (role IN ('STAFF', 'MANAGER', 'USER')),
  
  -- 슬랙 연동
  slack_user_id VARCHAR(255) UNIQUE,        -- 슬랙 유저 ID
  slack_access_token TEXT,                   -- 슬랙 액세스 토큰 (암호화 권장)
  
  -- 메타데이터
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  deleted_at TIMESTAMP WITH TIME ZONE        -- 소프트 삭제
);

-- 인덱스
CREATE INDEX idx_users_organization_id ON users(organization_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_users_role ON users(role) WHERE deleted_at IS NULL;

-- 제약 조건: STAFF는 organization_id가 NULL이어야 하고, MANAGER/USER는 NOT NULL이어야 함
ALTER TABLE users ADD CONSTRAINT check_organization_by_role
  CHECK (
    (role = 'STAFF' AND organization_id IS NULL) OR
    (role IN ('MANAGER', 'USER') AND organization_id IS NOT NULL)
  );

-- 주석
COMMENT ON TABLE users IS '사용자 (스태프 + 관리자 + 신규 입사자)';
COMMENT ON COLUMN users.organization_id IS '소속 조직 (STAFF는 NULL, MANAGER/USER는 필수)';
COMMENT ON COLUMN users.google_id IS '구글 OAuth ID (고유 식별자)';
COMMENT ON COLUMN users.avatar_url IS '프로필 사진 URL (구글에서 가져옴)';
COMMENT ON COLUMN users.role IS 'STAFF: 서비스 운영자 (백오피스), MANAGER: 조직 관리자, USER: 신규 입사자';
COMMENT ON COLUMN users.slack_user_id IS '슬랙 유저 ID (알림 전송용, 선택적)';
COMMENT ON COLUMN users.deleted_at IS 'NULL이 아니면 삭제된 사용자';
