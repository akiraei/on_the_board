-- questions: 문제 은행

CREATE TABLE questions (
  -- 기본 식별자
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- 조직 (멀티테넌시)
  organization_id UUID NOT NULL REFERENCES organizations(id),
  
  -- 문제 내용
  question_text TEXT NOT NULL,              -- 문제 텍스트
  
  -- 문제 타입: MULTIPLE_CHOICE (객관식) / TRUE_FALSE (O/X) / SHORT_ANSWER (주관식)
  question_type VARCHAR(50) NOT NULL CHECK (
    question_type IN ('MULTIPLE_CHOICE', 'TRUE_FALSE', 'SHORT_ANSWER')
  ),
  
  -- 선택지 (multiple_choice일 때만 사용)
  -- 예: ["Option A", "Option B", "Option C", "Option D"]
  choices JSONB,
  
  -- 정답
  -- 객관식: "A" or "0" (인덱스)
  -- O/X: "true" or "false"
  -- 주관식: 정답 키워드
  correct_answer TEXT NOT NULL,
  
  -- 점수
  points INTEGER DEFAULT 1,
  
  -- 순서
  order_index INTEGER DEFAULT 0,
  
  -- 메타데이터
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  deleted_at TIMESTAMP WITH TIME ZONE
);

-- 인덱스
CREATE INDEX idx_questions_organization_id ON questions(organization_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_questions_order ON questions(organization_id, order_index) WHERE deleted_at IS NULL;

-- 주석
COMMENT ON TABLE questions IS '문제 은행 (이벤트에서 참조, 조직별 격리)';
COMMENT ON COLUMN questions.organization_id IS '소속 조직 (데이터 격리)';
COMMENT ON COLUMN questions.question_type IS 'MULTIPLE_CHOICE: 객관식, TRUE_FALSE: O/X, SHORT_ANSWER: 주관식';
COMMENT ON COLUMN questions.choices IS '객관식 선택지 (JSONB 배열)';
COMMENT ON COLUMN questions.correct_answer IS '정답 (타입에 따라 형식 다름)';
COMMENT ON COLUMN questions.points IS '문제 배점';
