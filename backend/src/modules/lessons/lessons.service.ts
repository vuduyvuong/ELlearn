import { Injectable, NotFoundException, Optional } from '@nestjs/common';
import { IeltsLevel } from '@prisma/client';
import { CacheService } from '../../common/cache/cache.service';
import type { AuthUser } from '../../common/decorators/current-user.decorator';
import { hasProAccess } from '../../common/utils/access';
import { PrismaService } from '../../prisma/prisma.service';
import type { CreateCommentDto } from './lessons.schemas';

@Injectable()
export class LessonsService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly cache?: CacheService,
  ) {}

  async listCourses(level?: IeltsLevel) {
    const cacheKey = `courses:list:${level ?? 'ALL'}`;
    const load = () =>
      this.prisma.course.findMany({
        where: level ? { level } : undefined,
        orderBy: { order: 'asc' },
        include: {
          lessons: {
            orderBy: { order: 'asc' },
            select: {
              id: true,
              slug: true,
              title: true,
              summary: true,
              isPro: true,
              order: true,
              _count: { select: { vocabulary: true, grammar: true } },
            },
          },
        },
      });
    return this.cache ? this.cache.getOrSet(cacheKey, load, 60_000) : load();
  }

  async getLessonBySlug(slug: string, user?: AuthUser | null) {
    const lesson = await this.prisma.lesson.findUnique({
      where: { slug },
      include: {
        course: { select: { id: true, title: true, level: true, slug: true } },
        vocabulary: { orderBy: { createdAt: 'asc' } },
        grammar: {
          orderBy: { orderIndex: 'asc' },
          include: {
            exercises: {
              orderBy: { order: 'asc' },
              select: {
                id: true,
                type: true,
                prompt: true,
                hint: true,
                options: true,
                order: true,
              },
            },
            _count: { select: { exercises: true } },
          },
        },
        tests: {
          orderBy: { createdAt: 'asc' },
          take: 1,
          select: {
            id: true,
            title: true,
            timeLimit: true,
            isPro: true,
            _count: { select: { questions: true } },
          },
        },
        comments: {
          where: { parentId: null },
          orderBy: { createdAt: 'desc' },
          take: 30,
          include: {
            user: { select: { id: true, name: true, avatarUrl: true } },
            replies: {
              orderBy: { createdAt: 'asc' },
              include: {
                user: { select: { id: true, name: true, avatarUrl: true } },
              },
            },
          },
        },
      },
    });

    if (!lesson) {
      throw new NotFoundException(`Không tìm thấy bài học "${slug}"`);
    }

    const canAccess = !lesson.isPro || hasProAccess(user);
    const [nextLessons, userProgress] = await Promise.all([
      this.prisma.lesson.findMany({
        where: { order: { gt: lesson.order } },
        orderBy: { order: 'asc' },
        take: 3,
        select: { id: true, slug: true, title: true, isPro: true, order: true },
      }),
      user?.id
        ? this.prisma.userProgress.findUnique({
            where: {
              userId_lessonId: { userId: user.id, lessonId: lesson.id },
            },
            select: { status: true, completedAt: true },
          })
        : Promise.resolve(null),
    ]);

    const totalExerciseCount = lesson.grammar.reduce(
      (sum, g) => sum + (g._count?.exercises ?? 0),
      0,
    );

    return {
      id: lesson.id,
      slug: lesson.slug,
      title: lesson.title,
      summary: lesson.summary,
      content: canAccess
        ? lesson.content
        : {
            objectives:
              (lesson.content as Record<string, unknown>)?.objectives ?? [],
          },
      audioUrl: lesson.audioUrl,
      isPro: lesson.isPro,
      locked: !canAccess,
      order: lesson.order,
      totalVocabularyCount: lesson.vocabulary.length,
      totalGrammarCount: lesson.grammar.length,
      totalExerciseCount,
      lessonTest: lesson.tests[0] ?? null,
      nextLessons,
      course: lesson.course,
      vocabulary: canAccess ? lesson.vocabulary : lesson.vocabulary.slice(0, 3),
      grammar: canAccess ? lesson.grammar : lesson.grammar.slice(0, 1),
      comments: lesson.comments,
      userProgress,
    };
  }

  async addComment(lessonId: string, userId: string, dto: CreateCommentDto) {
    const exists = await this.prisma.lesson.findUnique({
      where: { id: lessonId },
      select: { id: true },
    });
    if (!exists) {
      throw new NotFoundException('Không tìm thấy bài học');
    }

    return this.prisma.comment.create({
      data: {
        lessonId,
        userId,
        body: dto.body,
        parentId: dto.parentId ?? null,
      },
      include: {
        user: { select: { id: true, name: true, avatarUrl: true } },
      },
    });
  }
}
