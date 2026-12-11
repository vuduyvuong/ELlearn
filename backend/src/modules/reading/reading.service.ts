import { Injectable, NotFoundException, Optional } from '@nestjs/common';
import { IeltsLevel, Prisma } from '@prisma/client';
import { CacheService } from '../../common/cache/cache.service';
import {
  buildPaginationMeta,
  parsePagination,
} from '../../common/utils/pagination';
import { PrismaService } from '../../prisma/prisma.service';
import type { CheckTranslationDto, SubmitReadingDto } from './reading.dto';
import {
  gradeEnglishTranslationLayer1,
  type TranslationSampleAnswer,
} from './reading.utils';

const IELTS_LEVELS: IeltsLevel[] = [
  'FOUNDATION',
  'BAND_5',
  'BAND_6',
  'BAND_7',
  'BAND_8',
];

@Injectable()
export class ReadingService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly cache?: CacheService,
  ) {}

  async listPassages(params: {
    level?: IeltsLevel;
    topic?: string;
    page?: string;
    limit?: string;
    userId?: string;
  }) {
    const { page, limit, skip } = parsePagination(
      params.page,
      params.limit,
      100,
      20,
    );
    const topic = params.topic?.trim();
    const where: Prisma.ReadingPassageWhereInput = {
      ...(params.level ? { level: params.level } : {}),
      ...(topic ? { topic: { contains: topic, mode: 'insensitive' } } : {}),
    };

    const [items, total, allPassages] = await Promise.all([
      this.prisma.readingPassage.findMany({
        where,
        orderBy: [{ level: 'asc' }, { orderIndex: 'asc' }],
        skip,
        take: limit,
        select: {
          id: true,
          slug: true,
          level: true,
          orderIndex: true,
          lengthType: true,
          title: true,
          titleVi: true,
          topic: true,
          estimatedMinutes: true,
          wordCount: true,
          _count: { select: { questions: true } },
        },
      }),
      this.prisma.readingPassage.count({ where }),
      this.prisma.readingPassage.findMany({
        select: { id: true, level: true },
      }),
    ]);

    const attemptMap = new Map<
      string,
      { score: number; passed: boolean; updatedAt: Date }
    >();
    if (params.userId) {
      const attempts = await this.prisma.userPracticeAttempt.findMany({
        where: { userId: params.userId, type: 'READING' },
      });
      for (const a of attempts) {
        const prev = attemptMap.get(a.targetId);
        if (!prev || a.score > prev.score) {
          attemptMap.set(a.targetId, {
            score: Math.max(a.score, prev?.score ?? 0),
            passed: a.passed || Boolean(prev?.passed),
            updatedAt: a.updatedAt,
          });
        }
      }
    }

    const levelProgress = IELTS_LEVELS.map((lvl) => {
      const ids = allPassages.filter((x) => x.level === lvl).map((x) => x.id);
      return {
        level: lvl,
        total: ids.length,
        completed: ids.filter((id) => attemptMap.get(id)?.passed).length,
      };
    });

    return {
      items: items.map((row) => {
        const prog = attemptMap.get(row.id);
        return {
          ...row,
          questionCount: row._count.questions,
          userProgress: prog
            ? {
                completed: prog.passed,
                bestScore: prog.score,
                lastAttemptAt: prog.updatedAt,
              }
            : null,
        };
      }),
      meta: buildPaginationMeta(page, limit, total),
      levelProgress,
    };
  }

  async getPassageBySlug(slug: string, userId?: string) {
    const passage = await this.prisma.readingPassage.findUnique({
      where: { slug },
      include: {
        questions: {
          orderBy: { orderIndex: 'asc' },
          select: {
            id: true,
            orderIndex: true,
            questionEn: true,
            questionVi: true,
            options: true,
          },
        },
      },
    });
    if (!passage) {
      throw new NotFoundException(`Không tìm thấy bài đọc "${slug}"`);
    }

    let userProgress: {
      completed: boolean;
      bestScore: number;
      lastAttemptAt: Date;
    } | null = null;
    if (userId) {
      const att = await this.prisma.userPracticeAttempt.findFirst({
        where: { userId, type: 'READING', targetId: passage.id },
        orderBy: [{ score: 'desc' }, { updatedAt: 'desc' }],
      });
      if (att) {
        userProgress = {
          completed: att.passed,
          bestScore: att.score,
          lastAttemptAt: att.updatedAt,
        };
      }
    }

    return {
      ...passage,
      paragraphsEn: passage.contentEn.split(/\n\s*\n/),
      userProgress,
    };
  }

  async submitPassage(slug: string, dto: SubmitReadingDto, userId?: string) {
    const passage = await this.prisma.readingPassage.findUnique({
      where: { slug },
      include: { questions: { orderBy: { orderIndex: 'asc' } } },
    });
    if (!passage) {
      throw new NotFoundException(`Không tìm thấy bài đọc "${slug}"`);
    }

    let correctCount = 0;
    const results = passage.questions.map((q) => {
      const selected = dto.answers[q.id] ?? null;
      const isCorrect = selected === q.correctIndex;
      if (isCorrect) correctCount += 1;
      return {
        questionId: q.id,
        orderIndex: q.orderIndex,
        selectedIndex: selected,
        correctIndex: q.correctIndex,
        isCorrect,
        explanationVi: q.explanationVi,
        evidenceQuote: q.evidenceQuote,
      };
    });

    const totalQuestions = Math.max(1, passage.questions.length);
    const score = Math.round((correctCount / totalQuestions) * 100);
    const passed = score >= 65;

    if (userId) {
      await this.prisma.userPracticeAttempt.create({
        data: {
          userId,
          type: 'READING',
          targetId: passage.id,
          score,
          passed,
          meta: { correctCount, totalQuestions },
        },
      });
    }

    return {
      slug,
      correctCount,
      totalQuestions,
      score,
      passed,
      paragraphsVi: passage.paragraphsVi,
      results,
    };
  }

  async listTranslationSets(params: { level?: IeltsLevel; userId?: string }) {
    const sets = await this.prisma.translationSet.findMany({
      where: params.level ? { level: params.level } : undefined,
      orderBy: [{ level: 'asc' }, { orderIndex: 'asc' }],
      include: {
        items: { select: { id: true } },
      },
    });

    const passedItemIds = new Set<string>();
    if (params.userId) {
      const attempts = await this.prisma.userPracticeAttempt.findMany({
        where: {
          userId: params.userId,
          type: 'TRANSLATION_ITEM',
          passed: true,
        },
        select: { targetId: true },
      });
      for (const a of attempts) passedItemIds.add(a.targetId);
    }

    return sets.map((s) => {
      const totalItems = s.items.length;
      const completedItems = s.items.filter((i) =>
        passedItemIds.has(i.id),
      ).length;
      return {
        id: s.id,
        slug: s.slug,
        level: s.level,
        orderIndex: s.orderIndex,
        difficulty: s.difficulty,
        title: s.title,
        topic: s.topic,
        description: s.description,
        targetGrammar: s.targetGrammar,
        totalItems,
        completedItems,
        setCompleted: totalItems > 0 && completedItems >= totalItems,
      };
    });
  }

  async getTranslationSetBySlug(slug: string, userId?: string) {
    const set = await this.prisma.translationSet.findUnique({
      where: { slug },
      include: {
        items: { orderBy: { orderIndex: 'asc' } },
      },
    });
    if (!set) {
      throw new NotFoundException(`Không tìm thấy bộ bài dịch "${slug}"`);
    }

    const progressMap = new Map<
      string,
      { score: number; passed: boolean; userAnswer: string | null }
    >();
    if (userId) {
      const attempts = await this.prisma.userPracticeAttempt.findMany({
        where: {
          userId,
          type: 'TRANSLATION_ITEM',
          targetId: { in: set.items.map((i) => i.id) },
        },
        orderBy: [{ score: 'desc' }, { updatedAt: 'desc' }],
      });
      for (const a of attempts) {
        if (!progressMap.has(a.targetId)) {
          progressMap.set(a.targetId, {
            score: a.score,
            passed: a.passed,
            userAnswer: a.userAnswer,
          });
        }
      }
    }

    const items = set.items.map((item) => ({
      id: item.id,
      orderIndex: item.orderIndex,
      difficulty: item.difficulty,
      vietnamesePrompt: item.vietnamesePrompt,
      contextNote: item.contextNote,
      focusGrammar: item.focusGrammar,
      hintVocab: item.hintVocab,
      userProgress: progressMap.get(item.id) ?? null,
    }));

    const passedItemsCount = items.filter((i) => i.userProgress?.passed).length;

    return {
      id: set.id,
      slug: set.slug,
      level: set.level,
      orderIndex: set.orderIndex,
      difficulty: set.difficulty,
      title: set.title,
      topic: set.topic,
      description: set.description,
      targetGrammar: set.targetGrammar,
      coreVocab: set.coreVocab,
      totalItems: items.length,
      passedItemsCount,
      setCompleted: items.length > 0 && passedItemsCount >= items.length,
      items,
    };
  }

  async checkTranslationItem(
    itemId: string,
    dto: CheckTranslationDto,
    userId?: string,
  ) {
    const item = await this.prisma.translationItem.findUnique({
      where: { id: itemId },
    });
    if (!item) {
      throw new NotFoundException('Không tìm thấy câu luyện dịch');
    }

    const sampleAnswers =
      (item.sampleAnswers as unknown as TranslationSampleAnswer[]) ?? [];
    const keyTokens = Array.isArray(item.keyTokens)
      ? (item.keyTokens as string[])
      : [];

    const grade = gradeEnglishTranslationLayer1(
      dto.userAnswer,
      sampleAnswers,
      keyTokens,
    );

    if (userId) {
      await this.prisma.userPracticeAttempt.create({
        data: {
          userId,
          type: 'TRANSLATION_ITEM',
          targetId: item.id,
          score: grade.score,
          passed: grade.passed,
          userAnswer: dto.userAnswer,
        },
      });
    }

    return {
      itemId: item.id,
      ...grade,
      sampleAnswers,
      breakdown: item.breakdown,
      explanationVi: item.explanationVi,
    };
  }
}
