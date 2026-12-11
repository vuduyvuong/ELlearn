import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";

import { normalizeBackendApiUrl } from "./api-client";

const API_URL =
  normalizeBackendApiUrl(process.env.INTERNAL_API_URL) ||
  normalizeBackendApiUrl(process.env.NEXT_PUBLIC_API_URL) ||
  "http://127.0.0.1:3001/api";
const BRIDGE_SECRET =
  process.env.JWT_SECRET || "ellearn-dev-jwt-secret-change-in-production";

const providers: NextAuthOptions["providers"] = [
  CredentialsProvider({
    name: "Email",
    credentials: {
      email: { label: "Email", type: "email" },
      password: { label: "Mật khẩu", type: "password" },
    },
    async authorize(credentials) {
      if (!credentials?.email || !credentials?.password) return null;

      const res = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: credentials.email,
          password: credentials.password,
        }),
      });

      const payload = await res.json().catch(() => null);
      if (!res.ok || !payload?.data?.accessToken) {
        throw new Error(payload?.message || "Đăng nhập thất bại");
      }

      const { accessToken, user } = payload.data;
      return {
        id: user.id,
        email: user.email,
        name: user.name,
        image: user.avatarUrl,
        role: user.role,
        plan: user.plan ?? "FREE",
        proExpiresAt: user.proExpiresAt ?? null,
        ieltsLevel: user.ieltsLevel,
        accessToken,
      };
    },
  }),
];

if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  providers.push(
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    }),
  );
}

export const authOptions: NextAuthOptions = {
  secret: process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET,
  providers,
  session: { strategy: "jwt" },
  pages: {
    signIn: "/login",
  },
  callbacks: {
    async jwt({ token, user, account, trigger }) {
      if (account?.provider === "google" && user?.email) {
        const res = await fetch(`${API_URL}/auth/oauth`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-oauth-bridge-secret": BRIDGE_SECRET,
          },
          body: JSON.stringify({
            email: user.email,
            name: user.name ?? undefined,
            avatarUrl: user.image ?? undefined,
          }),
        });
        const payload = await res.json().catch(() => null);
        if (res.ok && payload?.data?.accessToken) {
          token.id = payload.data.user.id;
          token.role = payload.data.user.role;
          token.plan = payload.data.user.plan ?? "FREE";
          token.proExpiresAt = payload.data.user.proExpiresAt ?? null;
          token.ieltsLevel = payload.data.user.ieltsLevel;
          token.accessToken = payload.data.accessToken;
        }
      } else if (user) {
        token.id = user.id;
        token.role = user.role;
        token.plan = user.plan ?? "FREE";
        token.proExpiresAt = user.proExpiresAt ?? null;
        token.ieltsLevel = user.ieltsLevel;
        token.accessToken = user.accessToken;
      } else if (trigger === "update" && token.accessToken) {
        const res = await fetch(`${API_URL}/auth/me`, {
          headers: { Authorization: `Bearer ${token.accessToken}` },
        });
        const payload = await res.json().catch(() => null);
        if (res.ok && payload?.data) {
          token.name = payload.data.name;
          token.role = payload.data.role;
          token.plan = payload.data.plan ?? "FREE";
          token.proExpiresAt = payload.data.proExpiresAt ?? null;
          token.ieltsLevel = payload.data.ieltsLevel;
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id ?? "";
        session.user.role = token.role ?? "STUDENT";
        session.user.plan = token.plan ?? "FREE";
        session.user.proExpiresAt = token.proExpiresAt ?? null;
        session.user.ieltsLevel = token.ieltsLevel ?? "FOUNDATION";
      }
      session.accessToken = token.accessToken;
      return session;
    },
  },
};
