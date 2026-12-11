import { Injectable } from '@nestjs/common';
import { IeltsLevel, Prisma } from '@prisma/client';
import type { AuthUser } from '../../common/decorators/current-user.decorator';
import { hasProAccess } from '../../common/utils/access';
import {
  buildPaginationMeta,
  parsePagination,
} from '../../common/utils/pagination';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class VocabularyService {
  constructor(private readonly prisma: PrismaService) {}

  async list(params: {
    level?: IeltsLevel;
    lessonId?: string;
    pos?: string;
    q?: string;
    page?: string;
    limit?: string;
    user?: AuthUser | null;
  }) {
    const { page, limit, skip } = parsePagination(
      params.page,
      params.limit,
      100,
      32,
    );
    const q = params.q?.trim();

    const where: Prisma.VocabularyWhereInput = {
      ...(params.level ? { level: params.level } : {}),
      ...(params.lessonId ? { lessonId: params.lessonId } : {}),
      ...(params.pos
        ? { partOfSpeech: { contains: params.pos, mode: 'insensitive' } }
        : {}),
      ...(q
        ? {
            OR: [
              { word: { contains: q, mode: 'insensitive' } },
              { meaningVi: { contains: q, mode: 'insensitive' } },
              { collocations: { contains: q, mode: 'insensitive' } },
              { wordFamily: { contains: q, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.vocabulary.findMany({
        where,
        orderBy: [{ lesson: { order: 'asc' } }, { word: 'asc' }],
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
        },
      }),
      this.prisma.vocabulary.count({ where }),
    ]);

    const pro = hasProAccess(params.user);
    return {
      data: items.map((item) => ({
        ...item,
        locked: Boolean(item.lesson?.isPro && !pro),
      })),
      meta: buildPaginationMeta(page, limit, total),
    };
  }

  async getLessonFilters(level?: IeltsLevel, user?: AuthUser | null) {
    const lessons = await this.prisma.lesson.findMany({
      where: level ? { course: { level } } : undefined,
      orderBy: { order: 'asc' },
      select: {
        id: true,
        order: true,
        title: true,
        slug: true,
        isPro: true,
        course: { select: { level: true } },
        _count: { select: { vocabulary: true, grammar: true } },
      },
    });
    const pro = hasProAccess(user);
    return {
      lessons: lessons.map((l) => ({
        id: l.id,
        order: l.order,
        title: l.title,
        slug: l.slug,
        level: l.course.level,
        isPro: l.isPro,
        locked: l.isPro && !pro,
        vocabCount: l._count.vocabulary,
        grammarCount: l._count.grammar,
      })),
    };
  }
}
