import path from "node:path";
import type { NextConfig } from "next";

function normalizeOrigin(raw?: string): string {
  const trimmed = (raw || "").trim().replace(/\/+$/, "").replace(/\/api$/i, "");
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith("localhost") || trimmed.startsWith("127.0.0.1")) {
    return `http://${trimmed}`;
  }
  return `https://${trimmed}`;
}

const apiOrigin =
  normalizeOrigin(process.env.INTERNAL_API_URL) ||
  normalizeOrigin(process.env.NEXT_PUBLIC_API_URL) ||
  "http://127.0.0.1:3001";
const directApiOrigin = normalizeOrigin(process.env.NEXT_PUBLIC_DIRECT_API_URL);
const allowedConnectOrigins = Array.from(
  new Set(
    [apiOrigin, directApiOrigin].filter((origin) =>
      /^https?:\/\//i.test(origin),
    ),
  ),
).join(" ");

const cspHeader = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  `img-src 'self' data: blob: https://img.vietqr.io ${allowedConnectOrigins} https:`,
  `media-src 'self' data: blob: ${allowedConnectOrigins}`,
  "font-src 'self' data: https: https://fonts.gstatic.com",
  `connect-src 'self' ${allowedConnectOrigins} https://accounts.google.com https://oauth2.googleapis.com`,
  "frame-ancestors 'self'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

const nextConfig: NextConfig = {
  outputFileTracingRoot: path.join(__dirname),
  poweredByHeader: false,
  compress: process.env.DISABLE_NEXT_COMPRESS !== "true",
  ...(process.env.NEXT_STANDALONE === "true" ? { output: "standalone" } : {}),
  images: {
    unoptimized: true,
  },
  experimental: {
    optimizePackageImports: ["lucide-react", "recharts", "framer-motion"],
  },
  async rewrites() {
    return {
      beforeFiles: [
        {
          source: "/api/auth/register",
          destination: `${apiOrigin}/api/auth/register`,
        },
        {
          source: "/api/auth/login",
          destination: `${apiOrigin}/api/auth/login`,
        },
        {
          source: "/api/auth/me",
          destination: `${apiOrigin}/api/auth/me`,
        },
        {
          source: "/api/auth/oauth",
          destination: `${apiOrigin}/api/auth/oauth`,
        },
        {
          source: "/api/auth/forgot-password",
          destination: `${apiOrigin}/api/auth/forgot-password`,
        },
        {
          source: "/api/auth/reset-password",
          destination: `${apiOrigin}/api/auth/reset-password`,
        },
      ],
      fallback: [
        {
          source: "/api/:path*",
          destination: `${apiOrigin}/api/:path*`,
        },
      ],
    };
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(self), microphone=(self), geolocation=(), payment=()",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=31536000; includeSubDomains",
          },
          { key: "X-DNS-Prefetch-Control", value: "off" },
          { key: "Content-Security-Policy", value: cspHeader },
        ],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
