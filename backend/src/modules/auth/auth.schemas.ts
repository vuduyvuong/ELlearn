import { z } from 'zod';

export const registerSchema = z.object({
  email: z.string().trim().email('Email không hợp lệ').max(180),
  password: z
    .string()
    .min(6, 'Mật khẩu cần tối thiểu 6 ký tự')
    .max(128, 'Mật khẩu quá dài'),
  name: z.string().trim().min(1, 'Vui lòng nhập tên').max(80).optional(),
  ieltsLevel: z
    .enum(['FOUNDATION', 'BAND_5', 'BAND_6', 'BAND_7', 'BAND_8'])
    .optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Email không hợp lệ'),
  password: z.string().min(1, 'Vui lòng nhập mật khẩu'),
});

export const oauthBridgeSchema = z.object({
  email: z.string().trim().email(),
  name: z.string().trim().max(80).optional(),
  avatarUrl: z.string().url().max(500).optional(),
});

export type RegisterDto = z.infer<typeof registerSchema>;
export type LoginDto = z.infer<typeof loginSchema>;
export type OAuthBridgeDto = z.infer<typeof oauthBridgeSchema>;
