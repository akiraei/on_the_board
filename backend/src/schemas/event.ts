import { z } from 'zod';

export const createEventSchema = z.object({
  schedule_id: z.string().uuid('Invalid schedule ID'),
  question_id: z.string().uuid('Invalid question ID'),
  day_offset: z.number().int().min(0, 'Day offset must be non-negative'),
  time: z
    .string()
    .regex(/^([0-1][0-9]|2[0-3]):[0-5][0-9]$/, 'Time must be in HH:mm format'),
});

export const updateEventSchema = z
  .object({
    question_id: z.string().uuid('Invalid question ID').optional(),
    day_offset: z.number().int().min(0).optional(),
    time: z
      .string()
      .regex(/^([0-1][0-9]|2[0-3]):[0-5][0-9]$/)
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided',
  });

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
