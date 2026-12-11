import { Injectable, NotFoundException } from '@nestjs/common';
import { z } from 'zod';
import { PrismaService } from '../../prisma/prisma.service';

export const updateProfileSchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  ieltsLevel: z
    .enum(['FOUNDATION', 'BAND_5', 'BAND_6', 'BAND_7', 'BAND_8'])
    .optional(),
  avatarUrl: z.string().url().max(500).nullable().optional(),
  age: z.number().int().min(6).max(110).nullable().optional(),
  location: z.string().trim().max(120).nullable().optional(),
  hometown: z.string().trim().max(120).nullable().optional(),
});

export type UpdateProfileDto = z.infer<typeof updateProfileSchema>;

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async getMe(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        age: true,
        location: true,
        hometown: true,
        aiMemoryNote: true,
        avatarUrl: true,
        role: true,
        plan: true,
        proExpiresAt: true,
        ieltsLevel: true,
        streakDays: true,
        lastStudyDate: true,
        createdAt: true,
      },
    });
    if (!user) throw new NotFoundException('Không tìm thấy tài khoản');
    return user;
  }

  async updateMe(userId: string, dto: UpdateProfileDto) {
    return this.prisma.user.update({
      where: { id: userId },
      data: {
        ...(dto.name !== undefined ? { name: dto.name } : {}),
        ...(dto.ieltsLevel !== undefined ? { ieltsLevel: dto.ieltsLevel } : {}),
        ...(dto.avatarUrl !== undefined ? { avatarUrl: dto.avatarUrl } : {}),
        ...(dto.age !== undefined ? { age: dto.age } : {}),
        ...(dto.location !== undefined ? { location: dto.location } : {}),
        ...(dto.hometown !== undefined ? { hometown: dto.hometown } : {}),
      },
      select: {
        id: true,
        email: true,
        name: true,
        age: true,
        location: true,
        hometown: true,
        avatarUrl: true,
        role: true,
        plan: true,
        proExpiresAt: true,
        ieltsLevel: true,
        streakDays: true,
      },
    });
  }

  async deleteMe(userId: string) {
    await this.prisma.user.delete({ where: { id: userId } });
    return { deleted: true };
  }
}
