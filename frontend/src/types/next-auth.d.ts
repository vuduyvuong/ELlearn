import type { IeltsLevel, PlanTier, Role } from "./index";

declare module "next-auth" {
  interface Session {
    accessToken?: string;
    user: {
      id: string;
      email?: string | null;
      name?: string | null;
      image?: string | null;
      role: Role;
      plan: PlanTier;
      proExpiresAt?: string | null;
      ieltsLevel: IeltsLevel;
    };
  }

  interface User {
    id: string;
    role: Role;
    plan: PlanTier;
    proExpiresAt?: string | null;
    ieltsLevel: IeltsLevel;
    accessToken?: string;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
    role?: Role;
    plan?: PlanTier;
    proExpiresAt?: string | null;
    ieltsLevel?: IeltsLevel;
    accessToken?: string;
  }
}
