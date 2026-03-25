import { z } from 'zod';

const questionTypeEnum = z.enum(['meeting', 'quiz']);

export const createQuestionSchema = z.object({
  type: questionTypeEnum,
  title: z.string().min(1, 'Title is required').max(255),
  content: z.string().min(1, 'Content is required'),
  options: z.array(z.string()).optional(),
  correct_answer: z.string().optional(),
});

export const updateQuestionSchema = z
  .object({
    type: questionTypeEnum.optional(),
    title: z.string().min(1).max(255).optional(),
    content: z.string().min(1).optional(),
    options: z.array(z.string()).optional(),
    correct_answer: z.string().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided',
  });

export type CreateQuestionInput = z.infer<typeof createQuestionSchema>;
export type UpdateQuestionInput = z.infer<typeof updateQuestionSchema>;
