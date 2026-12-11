import { PlanTier, Role } from '@prisma/client';

export interface AccessCheckUser {
  role?: Role;
  plan?: PlanTier;
  proExpiresAt?: Date | string | null;
}

export function isProBillingEnabled(): boolean {
  return process.env.ENABLE_PRO_BILLING === 'true';
}

export function hasProAccess(user?: AccessCheckUser | null): boolean {
  // When billing is disabled (free launch mode), all signed-in users unlock IELTS Foundation -> Band 8.0+
  if (!isProBillingEnabled()) {
    return true;
  }
  if (!user) return false;
  if (user.role === Role.ADMIN) return true;
  if (user.plan !== PlanTier.PRO) return false;
  if (!user.proExpiresAt) return true;
  return new Date(user.proExpiresAt).getTime() > Date.now();
}
