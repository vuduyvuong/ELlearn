import { z } from 'zod';

export const createCommentSchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, 'Nội dung bình luận không được trống')
    .max(1500),
  parentId: z.string().optional(),
});

export type CreateCommentDto = z.infer<typeof createCommentSchema>;
