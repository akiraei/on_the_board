import { pool } from '../db/index.js';
import type { Question } from '@ontheboard/types/models';
import { QuestionType } from '@ontheboard/types/constants';

interface CreateQuestionInput {
  questionText: string;
  questionType: QuestionType;
  choices?: string[];
  correctAnswer: string;
  points?: number;
  orderIndex?: number;
  organizationId: string;
}

interface UpdateQuestionInput {
  questionText?: string;
  choices?: string[];
  correctAnswer?: string;
  points?: number;
  orderIndex?: number;
}

export async function createQuestion(
  input: CreateQuestionInput
): Promise<Question> {
  const {
    questionText,
    questionType,
    choices,
    correctAnswer,
    points = 1,
    orderIndex = 0,
    organizationId,
  } = input;

  const result = await pool.query(
    `INSERT INTO questions (
      question_text, question_type, choices, correct_answer, points, order_index, organization_id
    ) VALUES ($1, $2, $3, $4, $5, $6, $7)
    RETURNING *`,
    [
      questionText,
      questionType,
      choices ? JSON.stringify(choices) : null,
      correctAnswer,
      points,
      orderIndex,
      organizationId,
    ]
  );

  return rowToQuestion(result.rows[0]);
}

export async function findById(id: string): Promise<Question | null> {
  const result = await pool.query(
    'SELECT * FROM questions WHERE id = $1 AND deleted_at IS NULL',
    [id]
  );

  if (result.rows.length === 0) {
    return null;
  }

  return rowToQuestion(result.rows[0]);
}

export async function getAllQuestions(
  organizationId: string,
  offset: number = 0,
  limit: number = 100
): Promise<{ questions: Question[]; total: number }> {
  // Get total count
  const countResult = await pool.query<{ count: string }>(
    `SELECT COUNT(*) FROM questions
     WHERE organization_id = $1 AND deleted_at IS NULL`,
    [organizationId]
  );
  const total = parseInt(countResult.rows[0].count);

  // Get paginated results
  const result = await pool.query(
    `SELECT * FROM questions
     WHERE organization_id = $1 AND deleted_at IS NULL
     ORDER BY order_index ASC
     LIMIT $2 OFFSET $3`,
    [organizationId, limit, offset]
  );

  return { questions: result.rows.map(rowToQuestion), total };
}

export async function getQuestionsByType(
  type: QuestionType
): Promise<Question[]> {
  const result = await pool.query(
    `SELECT * FROM questions
     WHERE question_type = $1 AND deleted_at IS NULL
     ORDER BY order_index ASC`,
    [type]
  );

  return result.rows.map(rowToQuestion);
}

export async function getQuestionsByIds(ids: string[]): Promise<Question[]> {
  if (ids.length === 0) {
    return [];
  }

  const result = await pool.query(
    `SELECT * FROM questions
     WHERE id = ANY($1) AND deleted_at IS NULL
     ORDER BY order_index ASC`,
    [ids]
  );

  return result.rows.map(rowToQuestion);
}

export async function updateQuestion(
  id: string,
  input: UpdateQuestionInput
): Promise<Question | null> {
  const fields: string[] = [];
  const values: any[] = [];
  let paramCount = 1;

  if (input.questionText !== undefined) {
    fields.push(`question_text = $${paramCount++}`);
    values.push(input.questionText);
  }
  if (input.choices !== undefined) {
    fields.push(`choices = $${paramCount++}`);
    values.push(JSON.stringify(input.choices));
  }
  if (input.correctAnswer !== undefined) {
    fields.push(`correct_answer = $${paramCount++}`);
    values.push(input.correctAnswer);
  }
  if (input.points !== undefined) {
    fields.push(`points = $${paramCount++}`);
    values.push(input.points);
  }
  if (input.orderIndex !== undefined) {
    fields.push(`order_index = $${paramCount++}`);
    values.push(input.orderIndex);
  }

  if (fields.length === 0) {
    return findById(id);
  }

  fields.push(`updated_at = NOW()`);
  values.push(id);

  const result = await pool.query(
    `UPDATE questions
     SET ${fields.join(', ')}
     WHERE id = $${paramCount} AND deleted_at IS NULL
     RETURNING *`,
    values
  );

  if (result.rows.length === 0) {
    return null;
  }

  return rowToQuestion(result.rows[0]);
}

export async function deleteQuestion(id: string): Promise<boolean> {
  const result = await pool.query(
    `UPDATE questions
     SET deleted_at = NOW()
     WHERE id = $1 AND deleted_at IS NULL
     RETURNING id`,
    [id]
  );

  return result.rows.length > 0;
}

function rowToQuestion(row: any): Question {
  return {
    id: row.id,
    organization_id: row.organization_id,
    question_text: row.question_text,
    question_type: row.question_type as QuestionType,
    choices: row.choices,
    correct_answer: row.correct_answer,
    points: row.points,
    order_index: row.order_index,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}
