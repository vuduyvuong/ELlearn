import {
  IeltsLevel,
  PlanTier,
  PrismaClient,
  ProgressStatus,
  Role,
} from '@prisma/client';
import * as bcrypt from 'bcryptjs';

/**
 * Local/Staging demo accounts + sample progress seeder.
 * Blocked automatically when NODE_ENV === 'production' unless ALLOW_DEMO_SEED=true.
 */
export async function seedDemo(
  prisma: PrismaClient,
  seededLessonIds?: string[],
  seededVocabIds?: string[],
) {
  if (
    process.env.NODE_ENV === 'production' &&
    process.env.ALLOW_DEMO_SEED !== 'true'
  ) {
    console.log(
      'Skipping demo user seed in production (use `npm run seed:admin` for your real admin account).',
    );
    return;
  }

  console.log('=== Seeding Local Dev Demo Accounts ===');
  const studentHash = await bcrypt.hash('Student123!', 10);
  const adminHash = await bcrypt.hash('Admin123!', 10);

  const student = await prisma.user.upsert({
    where: { email: 'hocvien@ellearn.vn' },
    update: { name: 'Minh Khôi (IELTS 6.5 Target)' },
    create: {
      email: 'hocvien@ellearn.vn',
      passwordHash: studentHash,
      name: 'Minh Khôi (IELTS 6.5 Target)',
      role: Role.STUDENT,
      plan: PlanTier.FREE,
      ieltsLevel: IeltsLevel.BAND_6,
      streakDays: 5,
      lastStudyDate: new Date(),
    },
  });

  await prisma.user.upsert({
    where: { email: 'admin@ellearn.vn' },
    update: { role: Role.ADMIN, plan: PlanTier.PRO },
    create: {
      email: 'admin@ellearn.vn',
      passwordHash: adminHash,
      name: 'ELlearn Admin',
      role: Role.ADMIN,
      plan: PlanTier.PRO,
      ieltsLevel: IeltsLevel.BAND_8,
      streakDays: 12,
      lastStudyDate: new Date(),
    },
  });

  const lessonIds =
    seededLessonIds ??
    (
      await prisma.lesson.findMany({
        orderBy: { order: 'asc' },
        take: 2,
        select: { id: true },
      })
    ).map((l) => l.id);

  if (lessonIds.length >= 2) {
    await prisma.userProgress.upsert({
      where: { userId_lessonId: { userId: student.id, lessonId: lessonIds[0] } },
      update: {
        status: ProgressStatus.COMPLETED,
        completedAt: new Date(Date.now() - 86_400_000),
      },
      create: {
        userId: student.id,
        lessonId: lessonIds[0],
        status: ProgressStatus.COMPLETED,
        completedAt: new Date(Date.now() - 86_400_000),
      },
    });
    await prisma.userProgress.upsert({
      where: { userId_lessonId: { userId: student.id, lessonId: lessonIds[1] } },
      update: { status: ProgressStatus.IN_PROGRESS },
      create: {
        userId: student.id,
        lessonId: lessonIds[1],
        status: ProgressStatus.IN_PROGRESS,
      },
    });
  }

  const vocabIds =
    seededVocabIds ??
    (
      await prisma.vocabulary.findMany({
        take: 12,
        select: { id: true },
      })
    ).map((v) => v.id);

  for (const vocabId of vocabIds.slice(0, 12)) {
    await prisma.srsCard.upsert({
      where: { userId_vocabId: { userId: student.id, vocabId } },
      update: {},
      create: {
        userId: student.id,
        vocabId,
        ease: 2.5,
        interval: 1,
        repetitions: 1,
        reps: 1,
        stability: 2.2,
        difficulty: 5.0,
        state: 'REVIEW',
        dueDate: new Date(),
        lastReviewedAt: new Date(Date.now() - 86_400_000),
      },
    });
  }

  console.log('Demo accounts ready: hocvien@ellearn.vn / admin@ellearn.vn');
}

if (require.main === module) {
  const prisma = new PrismaClient();
  seedDemo(prisma)
    .catch((e) => {
      console.error('seed:demo failed:', e);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
