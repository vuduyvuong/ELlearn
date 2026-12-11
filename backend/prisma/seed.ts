import { PrismaClient } from '@prisma/client';
import { seedCurriculum } from './seed-curriculum';
import { seedDemo } from './seed-demo';

const prisma = new PrismaClient();

async function main() {
  const { seededLessonIds, seededVocabIds } = await seedCurriculum(prisma);
  await seedDemo(prisma, seededLessonIds, seededVocabIds);
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
