import { z } from 'zod';

export const updateUserSlackSchema = z.object({
  slackUserId: z.string().min(1, 'Slack User ID is required'),
});

export type UpdateUserSlackInput = z.infer<typeof updateUserSlackSchema>;
