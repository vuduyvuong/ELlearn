import { Injectable, NotFoundException } from '@nestjs/common';
import { IeltsLevel, Prisma } from '@prisma/client';
import { z } from 'zod';
import type { AuthUser } from '../../common/decorators/current-user.decorator';
import { hasProAccess } from '../../common/utils/access';
import {
  buildPaginationMeta,
  parsePagination,
} from '../../common/utils/pagination';
import { PrismaService } from '../../prisma/prisma.service';

export const checkExerciseSchema = z.object({
  answer: z.string().trim().min(1, 'Vui lòng chọn hoặc nhập đáp án'),
});

export type CheckExerciseDto = z.infer<typeof checkExerciseSchema>;

@Injectable()
export class GrammarService {
  constructor(private readonly prisma: PrismaService) {}

  async list(params: {
    level?: IeltsLevel;
    lessonId?: string;
    difficulty?: string;
    q?: string;
    page?: string;
    limit?: string;
    user?: AuthUser | null;
  }) {
    const { page, limit, skip } = parsePagination(
      params.page,
      params.limit,
      100,
      20,
    );
    const diff = Number(params.difficulty);
    const q = params.q?.trim();

    const where: Prisma.GrammarWhereInput = {
      ...(params.level ? { level: params.level } : {}),
      ...(params.lessonId ? { lessonId: params.lessonId } : {}),
      ...(Number.isInteger(diff) && diff >= 1 && diff <= 3
        ? { difficulty: diff }
        : {}),
      ...(q
        ? {
            OR: [
              { pattern: { contains: q, mode: 'insensitive' } },
              { meaningVi: { contains: q, mode: 'insensitive' } },
              { explanation: { contains: q, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.grammar.findMany({
        where,
        orderBy: [
          { lesson: { order: 'asc' } },
          { orderIndex: 'asc' },
          { id: 'asc' },
        ],
        skip,
        take: limit,
        include: {
          lesson: {
            select: {
              id: true,
              title: true,
              slug: true,
              order: true,
              isPro: true,
            },
          },
          _count: { select: { exercises: true } },
        },
      }),
      this.prisma.grammar.count({ where }),
    ]);

    const pro = hasProAccess(params.user);
    return {
      data: items.map((g) => ({
        ...g,
        locked: g.isPro && !pro,
      })),
      meta: buildPaginationMeta(page, limit, total),
    };
  }

  async listExercises(params: {
    level?: IeltsLevel;
    grammarId?: string;
    limit?: string;
    user?: AuthUser | null;
  }) {
    const defaultTake = params.level || params.grammarId ? 50 : 150;
    const take = Math.min(
      200,
      Math.max(5, Number(params.limit) || defaultTake),
    );
    const where: Prisma.GrammarExerciseWhereInput = {
      ...(params.grammarId ? { grammarId: params.grammarId } : {}),
      ...(params.level ? { grammar: { level: params.level } } : {}),
    };

    const items = await this.prisma.grammarExercise.findMany({
      where,
      orderBy: [{ grammar: { lesson: { order: 'asc' } } }, { order: 'asc' }],
      take,
      select: {
        id: true,
        type: true,
        prompt: true,
        hint: true,
        options: true,
        order: true,
        grammar: {
          select: {
            id: true,
            pattern: true,
            meaningVi: true,
            level: true,
            isPro: true,
          },
        },
      },
    });

    return items;
  }

  async checkExercise(exerciseId: string, dto: CheckExerciseDto) {
    const ex = await this.prisma.grammarExercise.findUnique({
      where: { id: exerciseId },
      include: {
        grammar: { select: { id: true, pattern: true, meaningVi: true } },
      },
    });
    if (!ex) {
      throw new NotFoundException('Không tìm thấy bài tập ngữ pháp');
    }

    const normalize = (s: string) =>
      s.trim().toLowerCase().replace(/\s+/g, ' ');
    const isCorrect = normalize(dto.answer) === normalize(ex.correctAnswer);

    return {
      exerciseId: ex.id,
      isCorrect,
      selected: dto.answer,
      correctAnswer: ex.correctAnswer,
      explanation: ex.explanation,
      grammar: ex.grammar,
    };
  }
}
