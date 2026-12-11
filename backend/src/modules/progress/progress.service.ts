import { Injectable, NotFoundException, Optional } from '@nestjs/common';
import { IeltsLevel, ProgressStatus } from '@prisma/client';
import { z } from 'zod';
import { CacheService } from '../../common/cache/cache.service';
import { PrismaService } from '../../prisma/prisma.service';

export const updateLessonProgressSchema = z.object({
  status: z.enum(['NOT_STARTED', 'IN_PROGRESS', 'COMPLETED']),
});

export type UpdateLessonProgressDto = z.infer<
  typeof updateLessonProgressSchema
>;

const DAILY_STUDY_TARGET_MINUTES = 120;

@Injectable()
export class ProgressService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly cache?: CacheService,
  ) {}

  private toVnDateKey(date: Date): string {
    return new Date(date.getTime() + 7 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);
  }

  private getCurrentVnWeekDays(
    now: Date,
    activeDateKeys: Set<string>,
    streakDays: number,
    lastStudyDate: Date | null,
    todayCompleted: boolean,
  ) {
    const vnNow = new Date(now.getTime() + 7 * 60 * 60 * 1000);
    const utcDay = vnNow.getUTCDay();
    const mondayOffset = utcDay === 0 ? -6 : 1 - utcDay;
    const labels = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
    const todayKey = this.toVnDateKey(now);

    const streakKeys = new Set<string>();
    if (streakDays > 0 && lastStudyDate) {
      const lastKey = this.toVnDateKey(lastStudyDate);
      const todayMs = new Date(`${todayKey}T00:00:00Z`).getTime();
      const lastMs = new Date(`${lastKey}T00:00:00Z`).getTime();
      const diffDays = Math.round((todayMs - lastMs) / 86_400_000);
      if (diffDays >= 0 && diffDays <= 1) {
        for (let i = 0; i < Math.min(streakDays, 7); i++) {
          const d = new Date(lastMs - i * 86_400_000);
          streakKeys.add(d.toISOString().slice(0, 10));
        }
      }
    }

    const baseMondayUtc = Date.UTC(
      vnNow.getUTCFullYear(),
      vnNow.getUTCMonth(),
      vnNow.getUTCDate() + mondayOffset,
    );

    return labels.map((label, idx) => {
      const d = new Date(baseMondayUtc + idx * 86_400_000);
      const dateKey = d.toISOString().slice(0, 10);
      const isToday = dateKey === todayKey;
      const done = isToday
        ? todayCompleted
        : activeDateKeys.has(dateKey) || streakKeys.has(dateKey);
      return {
        label,
        dayOfMonth: d.getUTCDate(),
        dateKey,
        done,
        isToday,
      };
    });
  }

  getSummary(userId: string) {
    const cacheKey = `progress:summary:${userId}`;
    if (this.cache) {
      return this.cache.getOrSet(
        cacheKey,
        () => this.computeSummary(userId),
        10_000,
      );
    }
    return this.computeSummary(userId);
  }

  private async computeSummary(userId: string) {
    const now = new Date();
    const sevenDaysAgo = new Date(now.getTime() - 6 * 24 * 60 * 60 * 1000);

    const [
      user,
      completedLessons,
      totalLessons,
      learnedVocab,
      dueVocab,
      attempts,
      totalAttemptsCount,
      passedTestsCount,
      recentCards,
      recentCompletedLessons,
    ] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: userId },
        select: {
          streakDays: true,
          lastStudyDate: true,
          ieltsLevel: true,
          name: true,
        },
      }),
      this.prisma.userProgress.count({
        where: { userId, status: ProgressStatus.COMPLETED },
      }),
      this.prisma.lesson.count(),
      this.prisma.srsCard.count({
        where: { userId, repetitions: { gte: 1 } },
      }),
      this.prisma.srsCard.count({
        where: { userId, dueDate: { lte: now } },
      }),
      this.prisma.testAttempt.findMany({
        where: { userId, finishedAt: { gte: sevenDaysAgo } },
        orderBy: { finishedAt: 'asc' },
        include: { test: { select: { title: true, level: true } } },
      }),
      this.prisma.testAttempt.count({ where: { userId } }),
      this.prisma.testAttempt.count({
        where: { userId, score: { gte: 80 } },
      }),
      this.prisma.srsCard.findMany({
        where: { userId, lastReviewedAt: { gte: sevenDaysAgo } },
        select: { lastReviewedAt: true, repetitions: true, lapses: true },
      }),
      this.prisma.userProgress.findMany({
        where: {
          userId,
          status: ProgressStatus.COMPLETED,
          completedAt: { gte: sevenDaysAgo },
        },
        select: { completedAt: true },
      }),
    ]);

    const todayKey = this.toVnDateKey(now);
    const activeDateKeys = new Set<string>();
    let todayMinutes = 0;

    for (const card of recentCards) {
      if (!card.lastReviewedAt) continue;
      const k = this.toVnDateKey(card.lastReviewedAt);
      activeDateKeys.add(k);
      if (k === todayKey) todayMinutes += 1;
    }
    for (const att of attempts) {
      const k = this.toVnDateKey(att.finishedAt);
      activeDateKeys.add(k);
      if (k === todayKey) {
        const elapsed = Math.max(
          5,
          Math.min(
            25,
            Math.round(
              (att.finishedAt.getTime() - att.startedAt.getTime()) / 60_000,
            ),
          ),
        );
        todayMinutes += elapsed;
      }
    }
    for (const prog of recentCompletedLessons) {
      if (!prog.completedAt) continue;
      const k = this.toVnDateKey(prog.completedAt);
      activeDateKeys.add(k);
      if (k === todayKey) todayMinutes += 30;
    }

    const goalPct = Math.min(
      100,
      Math.round((todayMinutes / DAILY_STUDY_TARGET_MINUTES) * 100),
    );
    const weekDays = this.getCurrentVnWeekDays(
      now,
      activeDateKeys,
      user?.streakDays ?? 0,
      user?.lastStudyDate ?? null,
      todayMinutes >= DAILY_STUDY_TARGET_MINUTES,
    );

    const chartMap = new Map<
      string,
      { date: string; reviewed: number; accuracy: number; quizAvg: number }
    >();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 86_400_000);
      const key = d.toISOString().slice(0, 10);
      chartMap.set(key, {
        date: key.slice(5),
        reviewed: 0,
        accuracy: 0,
        quizAvg: 0,
      });
    }

    for (const c of recentCards) {
      if (!c.lastReviewedAt) continue;
      const key = c.lastReviewedAt.toISOString().slice(0, 10);
      const row = chartMap.get(key);
      if (row) row.reviewed += 1;
    }
    const quizByDay = new Map<string, number[]>();
    for (const a of attempts) {
      const key = a.finishedAt.toISOString().slice(0, 10);
      const arr = quizByDay.get(key) ?? [];
      arr.push(a.score);
      quizByDay.set(key, arr);
    }
    for (const [k, scores] of quizByDay) {
      const row = chartMap.get(k);
      if (row && scores.length > 0) {
        const avg = Math.round(
          scores.reduce((s, n) => s + n, 0) / scores.length,
        );
        row.quizAvg = avg;
        row.accuracy = avg;
      }
    }

    const avgQuizScore =
      attempts.length > 0
        ? Math.round(
            attempts.reduce((sum, a) => sum + a.score, 0) / attempts.length,
          )
        : 0;

    const xp =
      completedLessons * 120 +
      learnedVocab * 15 +
      totalAttemptsCount * 60 +
      passedTestsCount * 40 +
      (user?.streakDays ?? 0) * 25;
    const oxfordPoints = Math.round(xp / 10);
    const rankLevel = Math.floor(xp / 500) + 1;
    const rankTitles = [
      'Oxford Freshman',
      'IELTS Foundation Scholar',
      'Band 6.5 Contender',
      'Academic Fellow',
      'Band 8.0+ Master',
    ];
    const rankTitle =
      rankTitles[Math.min(rankTitles.length - 1, rankLevel - 1)];

    const badges = [
      {
        id: 'first-unit',
        stickerId: 'quill',
        title: 'Khởi hành Oxford',
        desc: 'Hoàn thành Unit đầu tiên trên lộ trình IELTS',
        rewardXp: 150,
        rewardPoints: 15,
        progress: Math.min(1, completedLessons),
        target: 1,
        unlocked: completedLessons >= 1,
      },
      {
        id: 'vocab-50',
        stickerId: 'lexicon',
        title: 'Kho Từ Học Thuật',
        desc: 'Ôn tập thành công 30 từ vựng IELTS qua FSRS',
        rewardXp: 300,
        rewardPoints: 30,
        progress: Math.min(30, learnedVocab),
        target: 30,
        unlocked: learnedVocab >= 30,
      },
      {
        id: 'streak-7',
        stickerId: 'crest',
        title: 'Kỷ Luật 7 Ngày',
        desc: 'Duy trì chuỗi học liên tiếp 7 ngày',
        rewardXp: 350,
        rewardPoints: 35,
        progress: Math.min(7, user?.streakDays ?? 0),
        target: 7,
        unlocked: (user?.streakDays ?? 0) >= 7,
      },
      {
        id: 'mock-ace',
        stickerId: 'crown',
        title: 'Bản Lĩnh Phòng Thi',
        desc: 'Đạt từ 80% trở lên ở 3 đề kiểm tra IELTS',
        rewardXp: 400,
        rewardPoints: 40,
        progress: Math.min(3, passedTestsCount),
        target: 3,
        unlocked: passedTestsCount >= 3,
      },
    ];

    return {
      streakDays: user?.streakDays ?? 0,
      ieltsLevel: user?.ieltsLevel ?? IeltsLevel.FOUNDATION,
      completedLessons,
      totalLessons,
      learnedVocab,
      dueVocab,
      avgQuizScore,
      recentAttempts: attempts.slice(-8).reverse(),
      weeklyChart: Array.from(chartMap.values()),
      dailyGoal: {
        todayMinutes,
        targetMinutes: DAILY_STUDY_TARGET_MINUTES,
        pct: goalPct,
        streakDays: user?.streakDays ?? 0,
        weekDays,
      },
      rewards: {
        xp,
        oxfordPoints,
        rankLevel,
        rankTitle,
        nextRankXp: rankLevel * 500,
        unlockedCount: badges.filter((b) => b.unlocked).length,
        totalBadges: badges.length,
        badges,
      },
    };
  }

  async getDailyPlan(userId: string) {
    const now = new Date();
    const todayKey = this.toVnDateKey(now);
    const yesterdayKey = this.toVnDateKey(new Date(now.getTime() - 86_400_000));

    const [user, allLessons, progresses, dueCount, srsRecent, attemptsRecent] =
      await Promise.all([
        this.prisma.user.findUnique({
          where: { id: userId },
          select: { name: true, ieltsLevel: true, streakDays: true },
        }),
        this.prisma.lesson.findMany({
          orderBy: { order: 'asc' },
          select: {
            id: true,
            slug: true,
            title: true,
            order: true,
            course: { select: { level: true } },
          },
        }),
        this.prisma.userProgress.findMany({
          where: { userId },
          include: { lesson: { select: { slug: true, title: true } } },
        }),
        this.prisma.srsCard.count({
          where: { userId, dueDate: { lte: now } },
        }),
        this.prisma.srsCard.findMany({
          where: {
            userId,
            lastReviewedAt: { gte: new Date(now.getTime() - 48 * 3600_000) },
          },
          select: { lastReviewedAt: true },
        }),
        this.prisma.testAttempt.findMany({
          where: {
            userId,
            finishedAt: { gte: new Date(now.getTime() - 48 * 3600_000) },
          },
          include: { test: { select: { id: true, title: true } } },
        }),
      ]);

    const completedSet = new Set(
      progresses
        .filter((p) => p.status === ProgressStatus.COMPLETED)
        .map((p) => p.lessonId),
    );
    const targetLevel = user?.ieltsLevel ?? IeltsLevel.FOUNDATION;
    const nextLesson =
      allLessons.find(
        (l) => l.course.level === targetLevel && !completedSet.has(l.id),
      ) ??
      allLessons.find((l) => !completedSet.has(l.id)) ??
      allLessons[0];

    const yLessons = progresses.filter(
      (p) => p.completedAt && this.toVnDateKey(p.completedAt) === yesterdayKey,
    );
    const ySrs = srsRecent.filter(
      (s) =>
        s.lastReviewedAt && this.toVnDateKey(s.lastReviewedAt) === yesterdayKey,
    ).length;
    const yQuizzes = attemptsRecent.filter(
      (a) => this.toVnDateKey(a.finishedAt) === yesterdayKey,
    );

    const tSrs = srsRecent.filter(
      (s) =>
        s.lastReviewedAt && this.toVnDateKey(s.lastReviewedAt) === todayKey,
    ).length;
    const tLesson = progresses.some(
      (p) => p.completedAt && this.toVnDateKey(p.completedAt) === todayKey,
    );
    const tQuiz = attemptsRecent.some(
      (a) => this.toVnDateKey(a.finishedAt) === todayKey,
    );

    const todayTasks = [
      {
        id: 'block-srs',
        kind: 'srs' as const,
        tag: 'Chặng 1 · Từ vựng FSRS',
        title:
          dueCount > 0
            ? `Ôn ${Math.min(25, dueCount)} thẻ từ vựng IELTS đến hạn`
            : 'Nạp 10 từ vựng học thuật mới vào FSRS',
        subtitle:
          'Kích hoạt trí nhớ dài hạn kèm phiên âm IPA UK/US & Collocations',
        estimatedMinutes: 20,
        doneToday: tSrs >= 5,
        href: '/flashcard?mode=srs',
        ctaLabel: 'Ôn thẻ FSRS',
      },
      {
        id: 'block-lesson',
        kind: 'lesson' as const,
        tag: 'Chặng 2 · Bài học trọng tâm',
        title: nextLesson
          ? nextLesson.title
          : 'Hoàn thành bài học IELTS tiếp theo',
        subtitle:
          'Đọc hội thoại, mổ xẻ ngữ pháp 4 tầng và ghi chú Examiner Tip',
        estimatedMinutes: 30,
        doneToday: tLesson,
        href: nextLesson ? `/lessons/${nextLesson.slug}` : '/courses',
        ctaLabel: 'Vào học ngay',
      },
      {
        id: 'block-phonics',
        kind: 'phonics' as const,
        tag: 'Chặng 3 · IPA, Gốc từ & Phrasal Verbs',
        title: 'Luyện 44 âm IPA, Gốc từ Latin & Cụm động từ IELTS',
        subtitle:
          'Sửa lỗi phát âm hay gặp của người Việt & học Synonym học thuật',
        estimatedMinutes: 20,
        doneToday: false,
        href: '/phonics',
        ctaLabel: 'Mở Phonics Studio',
      },
      {
        id: 'block-reading',
        kind: 'reading' as const,
        tag: 'Chặng 4 · Reading & Dịch Paraphrase',
        title: 'Đọc hiểu Academic & Dịch Việt → Anh nâng Band',
        subtitle:
          'Luyện tìm Evidence Quote và nâng cấp cấu trúc câu viết học thuật',
        estimatedMinutes: 20,
        doneToday: false,
        href: '/reading',
        ctaLabel: 'Luyện Đọc & Dịch',
      },
      {
        id: 'block-listening',
        kind: 'listening' as const,
        tag: 'Chặng 5 · Nghe chép chính tả & AI Voice',
        title: 'Luyện nghe 2 giọng Anh–Mỹ & Phản xạ Speaking với Coach Oliver',
        subtitle: 'Nghe Dictation nhiều tốc độ và hội thoại 1–1 IELTS Speaking',
        estimatedMinutes: 15,
        doneToday: false,
        href: '/flashcard?mode=audio',
        ctaLabel: 'Mở Audio Studio',
      },
      {
        id: 'block-quiz',
        kind: 'quiz' as const,
        tag: 'Chặng 6 · Kiểm tra & Thích ứng Adaptive',
        title: `Làm bài kiểm tra nhanh chặng ${targetLevel.replace('_', ' ')}`,
        subtitle: 'Chấm điểm tự động và cập nhật dự báo Band IELTS mục tiêu',
        estimatedMinutes: 15,
        doneToday: tQuiz,
        href: `/ielts/${targetLevel}`,
        ctaLabel: 'Luyện đề IELTS',
      },
    ];

    const completedTasksCount = todayTasks.filter((t) => t.doneToday).length;
    const completedMinutes = todayTasks
      .filter((t) => t.doneToday)
      .reduce((s, t) => s + t.estimatedMinutes, 0);

    return {
      todayKey,
      userName: user?.name || 'Học viên ELlearn',
      ieltsLevel: targetLevel,
      streakDays: user?.streakDays ?? 0,
      completedTotal: completedSet.size,
      totalLessons: allLessons.length,
      dailyTargetMinutes: DAILY_STUDY_TARGET_MINUTES,
      plannedTotalMinutes: DAILY_STUDY_TARGET_MINUTES,
      completedMinutes,
      totalEstimatedMinutes: DAILY_STUDY_TARGET_MINUTES,
      completedTasksCount,
      learnerHeadlineVi: `Lộ trình 2 tiếng/ngày (120 phút) hướng tới mục tiêu ${targetLevel.replace('_', ' ')}`,
      senseiAdviceVi:
        dueCount > 15
          ? `Coach Oliver nhắc nhẹ: bạn đang có ${dueCount} thẻ FSRS đến hạn — xử lý Chặng 1 trước để giữ trí nhớ sắc bén nhé!`
          : `Nhịp độ rất tốt! Hoàn thành đủ 6 chặng xen kẽ 4 kỹ năng giúp bạn tăng tốc Band điểm bền vững mà không bị quá tải.`,
      yesterdayRecap: {
        dateKey: yesterdayKey,
        hadActivity: yLessons.length > 0 || ySrs > 0 || yQuizzes.length > 0,
        summaryVi:
          yLessons.length > 0 || ySrs > 0 || yQuizzes.length > 0
            ? `Hôm qua bạn đã hoàn thành ${yLessons.length} bài học, ôn ${ySrs} thẻ FSRS và làm ${yQuizzes.length} đề kiểm tra.`
            : 'Hôm qua bạn nghỉ ngơi — hôm nay chỉ cần khởi động bằng 15 phút Flashcard FSRS để lấy lại chuỗi Streak!',
        stats: {
          lessonsCompleted: yLessons.length,
          srsReviewed: ySrs,
          quizzesTaken: yQuizzes.length,
          avgScore:
            yQuizzes.length > 0
              ? Math.round(
                  yQuizzes.reduce((s, a) => s + a.score, 0) / yQuizzes.length,
                )
              : null,
        },
        highlights: [
          ...yLessons.slice(0, 2).map((p) => ({
            label: 'Bài học hôm qua',
            detail: p.lesson.title,
            href: `/lessons/${p.lesson.slug}`,
          })),
          ...yQuizzes.slice(0, 1).map((a) => ({
            label: `Đề đạt ${a.score}%`,
            detail: a.test.title,
            href: `/quiz/${a.test.id}`,
          })),
        ],
      },
      todayTasks,
    };
  }

  async updateLessonProgress(
    userId: string,
    lessonId: string,
    dto: UpdateLessonProgressDto,
  ) {
    const lesson = await this.prisma.lesson.findUnique({
      where: { id: lessonId },
      select: { id: true },
    });
    if (!lesson) throw new NotFoundException('Không tìm thấy bài học');

    const now = new Date();
    const record = await this.prisma.userProgress.upsert({
      where: { userId_lessonId: { userId, lessonId } },
      update: {
        status: dto.status,
        completedAt: dto.status === 'COMPLETED' ? now : null,
      },
      create: {
        userId,
        lessonId,
        status: dto.status,
        completedAt: dto.status === 'COMPLETED' ? now : null,
      },
    });

    if (dto.status === 'COMPLETED') {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { streakDays: true, lastStudyDate: true },
      });
      if (user) {
        const todayKey = this.toVnDateKey(now);
        const lastKey = user.lastStudyDate
          ? this.toVnDateKey(user.lastStudyDate)
          : null;
        if (lastKey !== todayKey) {
          const yKey = this.toVnDateKey(new Date(now.getTime() - 86_400_000));
          await this.prisma.user.update({
            where: { id: userId },
            data: {
              streakDays: lastKey === yKey ? user.streakDays + 1 : 1,
              lastStudyDate: now,
            },
          });
        }
      }
    }

    this.cache?.del(`progress:summary:${userId}`);
    return record;
  }
}
