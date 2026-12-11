import { Injectable, NotFoundException, Optional } from '@nestjs/common';
import { IeltsLevel } from '@prisma/client';
import { z } from 'zod';
import { CacheService } from '../../common/cache/cache.service';
import { PrismaService } from '../../prisma/prisma.service';
import { calculateFsrs } from './fsrs';

export const reviewCardSchema = z.object({
  vocabId: z.string().min(1),
  quality: z.union([z.literal(0), z.literal(3), z.literal(4), z.literal(5)]),
});

export const bulkAddLessonSchema = z.object({
  lessonId: z.string().min(1),
});

export type ReviewCardDto = z.infer<typeof reviewCardSchema>;
export type BulkAddLessonDto = z.infer<typeof bulkAddLessonSchema>;

@Injectable()
export class SrsService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly cache?: CacheService,
  ) {}

  async getDueCards(userId: string, level?: IeltsLevel, limit = 30) {
    const now = new Date();
    const take = Math.min(80, Math.max(5, limit));

    const due = await this.prisma.srsCard.findMany({
      where: {
        userId,
        dueDate: { lte: now },
        ...(level ? { vocabulary: { level } } : {}),
      },
      orderBy: [{ dueDate: 'asc' }, { lapses: 'desc' }],
      take,
      include: {
        vocabulary: {
          include: {
            lesson: {
              select: { id: true, title: true, slug: true, order: true },
            },
          },
        },
      },
    });

    if (due.length > 0) return due;

    // Seed initial due cards smoothly if user has none yet
    const existingCount = await this.prisma.srsCard.count({
      where: { userId, ...(level ? { vocabulary: { level } } : {}) },
    });
    if (existingCount > 0) return [];

    const starterVocab = await this.prisma.vocabulary.findMany({
      where: level ? { level } : undefined,
      orderBy: [{ lesson: { order: 'asc' } }, { word: 'asc' }],
      take: 10,
      select: { id: true },
    });

    for (const v of starterVocab) {
      await this.prisma.srsCard.upsert({
        where: { userId_vocabId: { userId, vocabId: v.id } },
        update: {},
        create: { userId, vocabId: v.id, dueDate: now },
      });
    }

    return this.prisma.srsCard.findMany({
      where: {
        userId,
        dueDate: { lte: now },
        ...(level ? { vocabulary: { level } } : {}),
      },
      orderBy: { dueDate: 'asc' },
      take,
      include: {
        vocabulary: {
          include: {
            lesson: {
              select: { id: true, title: true, slug: true, order: true },
            },
          },
        },
      },
    });
  }

  async reviewCard(userId: string, dto: ReviewCardDto) {
    const vocab = await this.prisma.vocabulary.findUnique({
      where: { id: dto.vocabId },
      select: { id: true },
    });
    if (!vocab) {
      throw new NotFoundException('Không tìm thấy từ vựng');
    }

    const existing = await this.prisma.srsCard.findUnique({
      where: { userId_vocabId: { userId, vocabId: dto.vocabId } },
    });

    const now = new Date();
    const elapsedDays = existing?.lastReviewedAt
      ? Math.max(
          0.5,
          (now.getTime() - existing.lastReviewedAt.getTime()) / 86_400_000,
        )
      : 1;

    const next = calculateFsrs(
      existing
        ? {
            stability: existing.stability,
            difficulty: existing.difficulty,
            interval: existing.interval,
            reps: existing.reps,
            lapses: existing.lapses,
            state: existing.state as
              'NEW' | 'LEARNING' | 'REVIEW' | 'RELEARNING',
            ease: existing.ease,
          }
        : null,
      dto.quality,
      elapsedDays,
      now,
    );

    const card = await this.prisma.srsCard.upsert({
      where: { userId_vocabId: { userId, vocabId: dto.vocabId } },
      update: {
        ease: next.ease,
        interval: next.interval,
        repetitions: next.repetitions,
        reps: next.reps,
        lapses: next.lapses,
        stability: next.stability,
        difficulty: next.difficulty,
        state: next.state,
        dueDate: next.dueDate,
        lastReviewedAt: now,
      },
      create: {
        userId,
        vocabId: dto.vocabId,
        ease: next.ease,
        interval: next.interval,
        repetitions: next.repetitions,
        reps: next.reps,
        lapses: next.lapses,
        stability: next.stability,
        difficulty: next.difficulty,
        state: next.state,
        dueDate: next.dueDate,
        lastReviewedAt: now,
      },
      include: { vocabulary: true },
    });

    await this.touchStreak(userId, now);
    this.cache?.del(`progress:summary:${userId}`);
    return card;
  }

  async addLessonVocabToSrs(userId: string, lessonId: string) {
    const vocabs = await this.prisma.vocabulary.findMany({
      where: { lessonId },
      select: { id: true },
    });
    if (vocabs.length === 0) {
      throw new NotFoundException('Bài học chưa có từ vựng để nạp SRS');
    }

    const now = new Date();
    let added = 0;
    for (const v of vocabs) {
      const existing = await this.prisma.srsCard.findUnique({
        where: { userId_vocabId: { userId, vocabId: v.id } },
        select: { id: true },
      });
      if (!existing) {
        await this.prisma.srsCard.create({
          data: { userId, vocabId: v.id, dueDate: now },
        });
        added += 1;
      }
    }

    this.cache?.del(`progress:summary:${userId}`);
    return { totalInLesson: vocabs.length, added };
  }

  async getStats(userId: string) {
    const now = new Date();
    const [total, due, mastered, struggling] = await Promise.all([
      this.prisma.srsCard.count({ where: { userId } }),
      this.prisma.srsCard.count({ where: { userId, dueDate: { lte: now } } }),
      this.prisma.srsCard.count({ where: { userId, interval: { gte: 7 } } }),
      this.prisma.srsCard.count({ where: { userId, lapses: { gte: 2 } } }),
    ]);
    return { total, due, mastered, struggling };
  }

  private async touchStreak(userId: string, now: Date) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { streakDays: true, lastStudyDate: true },
    });
    if (!user) return;
    const toVnKey = (d: Date) =>
      new Date(d.getTime() + 7 * 3600_000).toISOString().slice(0, 10);
    const todayKey = toVnKey(now);
    const lastKey = user.lastStudyDate ? toVnKey(user.lastStudyDate) : null;
    if (lastKey === todayKey) return;

    const yesterdayKey = toVnKey(new Date(now.getTime() - 86_400_000));
    const nextStreak = lastKey === yesterdayKey ? user.streakDays + 1 : 1;
    await this.prisma.user.update({
      where: { id: userId },
      data: { streakDays: nextStreak, lastStudyDate: now },
    });
  }
}
