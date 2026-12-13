import type { NextFunction, Request, Response } from 'express';
import type { RedisService } from '../redis/redis.service';

interface RateBucket {
  count: number;
  resetAt: number;
}

interface RateLimitRule {
  prefix: string;
  limit: number;
  windowMs: number;
}

const RATE_RULES: RateLimitRule[] = [
  { prefix: '/api/auth/login', limit: 20, windowMs: 60_000 },
  { prefix: '/api/auth/register', limit: 15, windowMs: 60_000 },
  { prefix: '/api/auth/forgot-password', limit: 10, windowMs: 60_000 },
  { prefix: '/api/auth/reset-password', limit: 10, windowMs: 60_000 },
  { prefix: '/api/auth/oauth', limit: 30, windowMs: 60_000 },
  { prefix: '/api/billing/', limit: 40, windowMs: 60_000 },
  { prefix: '/api/admin/', limit: 80, windowMs: 60_000 },
  { prefix: '/api/ai/voice-roleplay', limit: 25, windowMs: 60_000 },
  { prefix: '/api/ai/', limit: 45, windowMs: 60_000 },
  { prefix: '/api/audio/', limit: 300, windowMs: 60_000 },
  { prefix: '/api/', limit: 6000, windowMs: 60_000 },
];

function normalizeIp(raw: string | undefined): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return 'unknown';
  return trimmed.startsWith('::ffff:') ? trimmed.slice(7) : trimmed;
}

export function extractClientIp(req: Request): string {
  if (process.env.TRUST_CLOUDFLARE_PROXY === 'true') {
    const cfIp = req.headers['cf-connecting-ip'];
    if (typeof cfIp === 'string' && cfIp.trim()) {
      return normalizeIp(cfIp);
    }
  }
  return normalizeIp(req.ip || req.socket?.remoteAddress);
}

export function createRateLimitMiddleware(redis?: RedisService) {
  const buckets = new Map<string, RateBucket>();
  const MAX_BUCKETS = 20_000;

  const consumeMemory = (
    key: string,
    windowMs: number,
    now: number,
  ): RateBucket => {
    if (buckets.size >= MAX_BUCKETS) {
      for (const [k, b] of buckets) {
        if (b.resetAt <= now) buckets.delete(k);
      }
      if (buckets.size >= MAX_BUCKETS) {
        const overflow = buckets.size - MAX_BUCKETS + 1;
        let removed = 0;
        for (const k of buckets.keys()) {
          buckets.delete(k);
          removed += 1;
          if (removed >= overflow) break;
        }
      }
    }

    const existing = buckets.get(key);
    if (!existing || existing.resetAt <= now) {
      const fresh = { count: 1, resetAt: now + windowMs };
      buckets.set(key, fresh);
      return fresh;
    }
    existing.count += 1;
    return existing;
  };

  return function rateLimitMiddleware(
    req: Request,
    res: Response,
    next: NextFunction,
  ): void {
    const path = req.originalUrl || req.url || '';
    if (path.startsWith('/api/health') || path.startsWith('/api/ping')) {
      next();
      return;
    }

    const rule =
      RATE_RULES.find((r) => path.startsWith(r.prefix)) ??
      RATE_RULES[RATE_RULES.length - 1];

    const ip = extractClientIp(req);
    const key = `${rule.prefix}:${ip}`;
    const now = Date.now();
    const windowSec = Math.max(1, Math.ceil(rule.windowMs / 1000));

    const finish = (count: number, retryAfterSec: number) => {
      const remaining = Math.max(0, rule.limit - count);
      res.setHeader('X-RateLimit-Limit', String(rule.limit));
      res.setHeader('X-RateLimit-Remaining', String(remaining));

      if (count > rule.limit) {
        res.setHeader('Retry-After', String(retryAfterSec));
        res.status(429).json({
          statusCode: 429,
          code: 'RATE_LIMIT_EXCEEDED',
          message: `Bạn thao tác quá nhanh. Vui lòng thử lại sau ${retryAfterSec} giây.`,
        });
        return;
      }

      next();
    };

    const consumeFallback = () => {
      const bucket = consumeMemory(key, rule.windowMs, now);
      finish(
        bucket.count,
        Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
      );
    };

    if (redis?.isConnected()) {
      const redisKey = `rl:${rule.prefix}:${ip}`;
      void redis
        .incrWithTtl(redisKey, windowSec)
        .then((redisCount) => {
          if (redisCount !== null) {
            finish(redisCount, windowSec);
            return;
          }
          consumeFallback();
        })
        .catch(() => consumeFallback());
      return;
    }

    consumeFallback();
  };
}

export function securityHeadersMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const reqPath = req.originalUrl || req.url || '';
  const isCrossOriginMedia =
    reqPath.startsWith('/api/audio/') ||
    reqPath === '/api/audio' ||
    reqPath.startsWith('/uploads/') ||
    reqPath === '/uploads';

  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-DNS-Prefetch-Control', 'off');
  res.setHeader(
    'Permissions-Policy',
    'camera=(), microphone=(self), geolocation=(), payment=()',
  );
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  res.setHeader(
    'Cross-Origin-Resource-Policy',
    isCrossOriginMedia ? 'cross-origin' : 'same-site',
  );
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'none'; frame-ancestors 'none'",
  );
  if (typeof res.vary === 'function') {
    res.vary('Origin');
  }
  next();
}
