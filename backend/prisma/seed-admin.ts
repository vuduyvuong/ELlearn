import { IeltsLevel, PlanTier, PrismaClient, Role } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

/**
 * Production-safe Admin creator.
 * Usage:
 *   ADMIN_EMAIL=you@yourdomain.com ADMIN_PASSWORD="StrongPassword!2026" npm run seed:admin
 */
async function main() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD?.trim();
  const name = process.env.ADMIN_NAME?.trim() || 'ELlearn Administrator';

  if (!email || !email.includes('@')) {
    throw new Error('Missing valid ADMIN_EMAIL environment variable.');
  }
  if (!password || password.length < 10) {
    throw new Error(
      'ADMIN_PASSWORD must be at least 10 characters long for production security.',
    );
  }

  const prisma = new PrismaClient();
  try {
    const passwordHash = await bcrypt.hash(password, 10);
    const admin = await prisma.user.upsert({
      where: { email },
      update: { role: Role.ADMIN, plan: PlanTier.PRO, name, passwordHash },
      create: {
        email,
        name,
        passwordHash,
        role: Role.ADMIN,
        plan: PlanTier.PRO,
        ieltsLevel: IeltsLevel.BAND_8,
      },
      select: { id: true, email: true, role: true, plan: true },
    });
    console.log('Production Admin upserted successfully:', admin);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error('seed:admin failed:', e instanceof Error ? e.message : e);
  process.exit(1);
});
