import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { IeltsLevel, ProgressStatus, TestType } from '@prisma/client';
import { randomUUID } from 'crypto';
import { z } from 'zod';
import { CacheService } from '../../common/cache/cache.service';
import { PrismaService } from '../../prisma/prisma.service';

export const submitAttemptSchema = z.object({
  answers: z.record(z.string(), z.string()),
  startedAt: z.string().optional(),
});

export const startAdaptiveSchema = z.object({
  level: z.enum(['FOUNDATION', 'BAND_5', 'BAND_6', 'BAND_7', 'BAND_8']),
  questionCount: z.number().int().min(6).max(20).default(12),
});

export const answerAdaptiveSchema = z.object({
  sessionId: z.string().min(1),
  questionId: z.string().min(1),
  selected: z.string().min(1),
});

export type SubmitAttemptDto = z.infer<typeof submitAttemptSchema>;
export type StartAdaptiveDto = z.infer<typeof startAdaptiveSchema>;
export type AnswerAdaptiveDto = z.infer<typeof answerAdaptiveSchema>;

interface AdaptiveBankQuestion {
  id: string;
  prompt: string;
  promptContext: string | null;
  options: string[];
  correctAnswer: string;
  explanation: string | null;
  tier: 1 | 2 | 3;
  categoryLabel: string;
}

interface AdaptiveSession {
  id: string;
  userId: string;
  level: IeltsLevel;
  totalQuestions: number;
  theta: number;
  currentTier: 1 | 2 | 3;
  bank: AdaptiveBankQuestion[];
  askedIds: Set<string>;
  currentQuestion: AdaptiveBankQuestion | null;
  results: {
    questionId: string;
    prompt: string;
    selected: string;
    correctAnswer: string;
    isCorrect: boolean;
    explanation: string | null;
    tier: 1 | 2 | 3;
    categoryLabel: string;
  }[];
  createdAt: number;
}

const BAND_BASE_SCORE: Record<IeltsLevel, number> = {
  FOUNDATION: 4.5,
  BAND_5: 5.5,
  BAND_6: 6.5,
  BAND_7: 7.5,
  BAND_8: 8.5,
};

@Injectable()
export class TestsService {
  private readonly adaptiveSessions = new Map<string, AdaptiveSession>();

  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly cache?: CacheService,
  ) {}

  async listTests(level?: IeltsLevel, type?: TestType) {
    return this.prisma.test.findMany({
      where: {
        ...(level ? { level } : {}),
        ...(type ? { type } : {}),
      },
      orderBy: [
        { type: 'desc' },
        { lesson: { order: 'asc' } },
        { createdAt: 'asc' },
      ],
      select: {
        id: true,
        title: true,
        description: true,
        level: true,
        type: true,
        timeLimit: true,
        isPro: true,
        lesson: { select: { id: true, slug: true, title: true, order: true } },
        _count: { select: { questions: true } },
      },
    });
  }

  async getTestForTaking(id: string, userTier: 'FREE' | 'PRO') {
    const test = await this.prisma.test.findUnique({
      where: { id },
      include: {
        questions: {
          orderBy: { order: 'asc' },
          select: {
            id: true,
            prompt: true,
            promptContext: true,
            options: true,
            order: true,
          },
        },
      },
    });
    if (!test) {
      throw new NotFoundException('Không tìm thấy đề kiểm tra');
    }
    if (test.isPro && userTier !== 'PRO') {
      throw new ForbiddenException({
        message: 'Đề thi này dành cho học viên ELlearn Pro',
        code: 'PRO_REQUIRED',
      });
    }
    return test;
  }

  async submitAttempt(
    userId: string,
    testId: string,
    dto: SubmitAttemptDto,
    userTier: 'FREE' | 'PRO',
  ) {
    const test = await this.prisma.test.findUnique({
      where: { id: testId },
      include: {
        questions: { orderBy: { order: 'asc' } },
      },
    });
    if (!test) throw new NotFoundException('Không tìm thấy đề kiểm tra');
    if (test.isPro && userTier !== 'PRO') {
      throw new ForbiddenException({
        message: 'Đề thi này dành cho học viên ELlearn Pro',
        code: 'PRO_REQUIRED',
      });
    }

    let correctCount = 0;
    const results = test.questions.map((q) => {
      const selected = (dto.answers[q.id] ?? '').trim();
      const isCorrect =
        selected.toLowerCase() === q.correctAnswer.trim().toLowerCase();
      if (isCorrect) correctCount += 1;
      return {
        questionId: q.id,
        selected,
        correctAnswer: q.correctAnswer,
        isCorrect,
        explanation: q.explanation,
      };
    });

    const totalQuestions = Math.max(1, test.questions.length);
    const score = Number(((correctCount / totalQuestions) * 100).toFixed(1));
    const startedAt = dto.startedAt ? new Date(dto.startedAt) : new Date();
    const safeStartedAt = Number.isNaN(startedAt.getTime())
      ? new Date()
      : startedAt;

    const attempt = await this.prisma.testAttempt.create({
      data: {
        userId,
        testId,
        score,
        totalQuestions,
        correctCount,
        answers: results,
        startedAt: safeStartedAt,
        finishedAt: new Date(),
      },
    });

    this.cache?.del(`progress:summary:${userId}`);

    return {
      attemptId: attempt.id,
      score,
      totalQuestions,
      correctCount,
      estimatedBand: this.scoreToBand(score, test.level),
      results,
    };
  }

  private scoreToBand(scorePct: number, level: IeltsLevel): number {
    const target = BAND_BASE_SCORE[level];
    const delta = ((scorePct - 75) / 25) * 1.0;
    const raw = Math.max(3.5, Math.min(9.0, target + delta));
    return Math.round(raw * 2) / 2;
  }

  async getReadinessByLevel(userId: string | undefined, level: IeltsLevel) {
    const [totalLessons, totalVocab, totalTests] = await Promise.all([
      this.prisma.lesson.count({ where: { course: { level } } }),
      this.prisma.vocabulary.count({ where: { level } }),
      this.prisma.test.count({ where: { level } }),
    ]);

    if (!userId) {
      return {
        level,
        readinessScore: 0,
        estimatedPassProbability: 0,
        estimatedBand: Math.max(4.0, BAND_BASE_SCORE[level] - 1.5),
        authenticated: false,
        totalTests,
        breakdown: {
          completedLessons: 0,
          totalLessons,
          lessonsPct: 0,
          masteredVocab: 0,
          totalVocab,
          vocabPct: 0,
          quizAvg: 0,
          attemptCount: 0,
        },
        adviceVi:
          'Đăng nhập để hệ thống phân tích mức độ sẵn sàng đạt Band mục tiêu từ bài học, thẻ FSRS và điểm đề thi thử của bạn.',
      };
    }

    const [completedLessons, masteredVocab, attempts] = await Promise.all([
      this.prisma.userProgress.count({
        where: {
          userId,
          status: ProgressStatus.COMPLETED,
          lesson: { course: { level } },
        },
      }),
      this.prisma.srsCard.count({
        where: {
          userId,
          repetitions: { gte: 1 },
          vocabulary: { level },
        },
      }),
      this.prisma.testAttempt.findMany({
        where: { userId, test: { level } },
        select: { score: true },
        orderBy: { finishedAt: 'desc' },
        take: 12,
      }),
    ]);

    const lessonsPct =
      totalLessons > 0
        ? Math.round((completedLessons / totalLessons) * 100)
        : 0;
    const vocabPct =
      totalVocab > 0 ? Math.round((masteredVocab / totalVocab) * 100) : 0;
    const quizAvg =
      attempts.length > 0
        ? Math.round(
            attempts.reduce((s, a) => s + a.score, 0) / attempts.length,
          )
        : 0;

    const readinessScore = Math.round(
      lessonsPct * 0.35 + vocabPct * 0.3 + quizAvg * 0.35,
    );
    const estimatedPassProbability = Math.min(
      98,
      Math.max(
        12,
        Math.round(readinessScore * 0.95 + (attempts.length > 0 ? 5 : 0)),
      ),
    );
    const estimatedBand = this.scoreToBand(
      Math.max(readinessScore, quizAvg),
      level,
    );

    const adviceVi =
      readinessScore >= 80
        ? `Nền tảng ${level.replace('_', ' ')} rất vững (dự báo Band ${estimatedBand}). Hãy bấm làm Đề Thích Ứng Adaptive để chốt phong độ!`
        : readinessScore >= 45
          ? `Bạn đang tiến triển tốt (${readinessScore}%). Hãy hoàn tất thêm bài học và ôn đều thẻ FSRS để đẩy tỷ lệ đạt Band mục tiêu vượt 80%.`
          : `Hãy bắt đầu từ Unit đầu tiên của chặng này, nạp từ vựng vào FSRS và làm bài kiểm tra cuối bài để Coach Oliver đo chuẩn xác hơn.`;

    return {
      level,
      readinessScore,
      estimatedPassProbability,
      estimatedBand,
      authenticated: true,
      totalTests,
      breakdown: {
        completedLessons,
        totalLessons,
        lessonsPct,
        masteredVocab,
        totalVocab,
        vocabPct,
        quizAvg,
        attemptCount: attempts.length,
      },
      adviceVi,
    };
  }

  async startAdaptiveTest(
    userId: string,
    dto: StartAdaptiveDto,
    userTier: 'FREE' | 'PRO',
  ) {
    this.cleanupOldSessions();
    const level = dto.level;

    const tests = await this.prisma.test.findMany({
      where: {
        level,
        ...(userTier !== 'PRO' ? { isPro: false } : {}),
      },
      include: {
        questions: true,
      },
    });

    const bank: AdaptiveBankQuestion[] = [];
    for (const t of tests) {
      for (const q of t.questions) {
        const opts = Array.isArray(q.options) ? (q.options as string[]) : [];
        if (opts.length < 2) continue;
        const isGrammar = (q.promptContext || '').includes('Ngữ pháp');
        const tier: 1 | 2 | 3 =
          t.type === TestType.MOCK_IELTS ? 3 : isGrammar ? 2 : 1;
        bank.push({
          id: q.id,
          prompt: q.prompt,
          promptContext: q.promptContext,
          options: opts,
          correctAnswer: q.correctAnswer,
          explanation: q.explanation,
          tier,
          categoryLabel: isGrammar
            ? 'Grammatical Range & Accuracy'
            : 'Lexical Resource',
        });
      }
    }

    if (bank.length === 0) {
      throw new NotFoundException(
        'Chưa có đủ ngân hàng câu hỏi cho chế độ Adaptive ở cấp độ này',
      );
    }

    const totalQuestions = Math.min(dto.questionCount, bank.length);
    const session: AdaptiveSession = {
      id: randomUUID(),
      userId,
      level,
      totalQuestions,
      theta: 0,
      currentTier: 2,
      bank,
      askedIds: new Set<string>(),
      currentQuestion: null,
      results: [],
      createdAt: Date.now(),
    };

    const first = this.pickNextQuestion(session);
    session.currentQuestion = first;
    this.adaptiveSessions.set(session.id, session);

    return {
      sessionId: session.id,
      level,
      totalQuestions,
      currentIndex: 1,
      currentTier: first.tier,
      estimatedTheta: session.theta,
      question: this.toPublicAdaptiveQuestion(first),
    };
  }

  submitAdaptiveAnswer(userId: string, dto: AnswerAdaptiveDto) {
    const session = this.adaptiveSessions.get(dto.sessionId);
    if (!session || session.userId !== userId) {
      throw new NotFoundException(
        'Phiên thi thích ứng không tồn tại hoặc đã hết hạn',
      );
    }
    if (
      !session.currentQuestion ||
      session.currentQuestion.id !== dto.questionId
    ) {
      throw new BadRequestException('Câu hỏi không khớp với phiên hiện tại');
    }

    const q = session.currentQuestion;
    const isCorrect =
      dto.selected.trim().toLowerCase() ===
      q.correctAnswer.trim().toLowerCase();

    const stepDelta = q.tier === 3 ? 0.42 : q.tier === 2 ? 0.34 : 0.26;
    session.theta = Number(
      Math.max(
        -2.5,
        Math.min(2.5, session.theta + (isCorrect ? stepDelta : -stepDelta)),
      ).toFixed(2),
    );

    session.currentTier =
      session.theta >= 0.55 ? 3 : session.theta <= -0.45 ? 1 : 2;

    const feedback = {
      questionId: q.id,
      prompt: q.prompt,
      selected: dto.selected,
      correctAnswer: q.correctAnswer,
      isCorrect,
      explanation: q.explanation,
      tier: q.tier,
      categoryLabel: q.categoryLabel,
    };
    session.results.push(feedback);

    const finished =
      session.results.length >= session.totalQuestions ||
      session.askedIds.size >= session.bank.length;

    if (finished) {
      this.adaptiveSessions.delete(session.id);
      const correctCount = session.results.filter((r) => r.isCorrect).length;
      const scorePercent = Math.round(
        (correctCount / Math.max(1, session.results.length)) * 100,
      );
      const estimatedPassProbability = Math.min(
        97,
        Math.max(
          15,
          Math.round(50 + session.theta * 20 + (scorePercent - 50) * 0.4),
        ),
      );
      const estimatedBand = this.scoreToBand(scorePercent, session.level);

      const tierStats = ([1, 2, 3] as const).map((tier) => {
        const rows = session.results.filter((r) => r.tier === tier);
        return {
          tier,
          label:
            tier === 1
              ? 'Tầng 1 · Nền tảng Từ vựng'
              : tier === 2
                ? 'Tầng 2 · Ngữ pháp IELTS'
                : 'Tầng 3 · Tổng hợp Phòng thi',
          total: rows.length,
          correct: rows.filter((r) => r.isCorrect).length,
        };
      });

      const weakMap = new Map<string, number>();
      for (const r of session.results) {
        if (!r.isCorrect) {
          weakMap.set(r.categoryLabel, (weakMap.get(r.categoryLabel) ?? 0) + 1);
        }
      }
      const weakAreas = Array.from(weakMap.entries())
        .sort((a, b) => b[1] - a[1])
        .map(([k, v]) => `${k} (sai ${v} câu)`);

      const readinessVerdictVi =
        scorePercent >= 80
          ? `Xuất sắc! Phong độ ước tính tương đương IELTS Band ${estimatedBand} (tỷ lệ đạt mục tiêu ${estimatedPassProbability}%).`
          : scorePercent >= 60
            ? `Khá ổn định (dự báo Band ${estimatedBand}). Chỉ cần củng cố phần câu sai bên dưới là bạn sẵn sàng bứt phá!`
            : `Cần ôn chắc lại phần nền tảng (ước tính Band ${estimatedBand}). Hãy luyện lại các bài Grammar & Flashcard FSRS trong chặng này.`;

      return {
        sessionId: session.id,
        finished: true,
        level: session.level,
        answeredCount: session.results.length,
        totalQuestions: session.totalQuestions,
        correctCount,
        scorePercent,
        estimatedTheta: session.theta,
        estimatedBand,
        estimatedPassProbability,
        readinessVerdictVi,
        tierStats,
        weakAreas,
        results: session.results,
        lastResult: feedback,
        nextQuestion: null,
      };
    }

    const nextQ = this.pickNextQuestion(session);
    session.currentQuestion = nextQ;

    return {
      sessionId: session.id,
      finished: false,
      answeredCount: session.results.length,
      totalQuestions: session.totalQuestions,
      estimatedTheta: session.theta,
      lastResult: feedback,
      nextQuestion: this.toPublicAdaptiveQuestion(nextQ),
    };
  }

  private pickNextQuestion(session: AdaptiveSession): AdaptiveBankQuestion {
    const remaining = session.bank.filter((q) => !session.askedIds.has(q.id));
    const exactTier = remaining.filter((q) => q.tier === session.currentTier);
    const pool = exactTier.length > 0 ? exactTier : remaining;
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    session.askedIds.add(chosen.id);
    return chosen;
  }

  private toPublicAdaptiveQuestion(q: AdaptiveBankQuestion) {
    return {
      id: q.id,
      prompt: q.prompt,
      promptContext: q.promptContext,
      options: q.options,
      tier: q.tier,
      categoryLabel: q.categoryLabel,
    };
  }

  private cleanupOldSessions() {
    const cutoff = Date.now() - 45 * 60_000;
    for (const [id, s] of this.adaptiveSessions) {
      if (s.createdAt < cutoff) this.adaptiveSessions.delete(id);
    }
  }
}
