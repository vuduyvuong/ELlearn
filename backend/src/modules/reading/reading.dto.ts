import { z } from 'zod';

export const submitReadingSchema = z.object({
  answers: z.record(z.string(), z.number().int().min(0).max(5)),
});

export const checkTranslationSchema = z.object({
  userAnswer: z
    .string()
    .trim()
    .min(2, 'Vui lòng nhập câu tiếng Anh của bạn')
    .max(1000),
  useAiReview: z.boolean().optional().default(false),
});

export type SubmitReadingDto = z.infer<typeof submitReadingSchema>;
export type CheckTranslationDto = z.infer<typeof checkTranslationSchema>;
