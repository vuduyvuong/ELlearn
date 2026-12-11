import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { json, urlencoded } from 'express';
import type { NextFunction, Request, Response } from 'express';
import { join } from 'path';
import { gzip } from 'zlib';
import { AppModule } from './app.module';
import { GlobalExceptionFilter } from './common/filters/http-exception.filter';
import { ResponseInterceptor } from './common/interceptors/response.interceptor';
import { RedisService } from './common/redis/redis.service';
import {
  createRateLimitMiddleware,
  securityHeadersMiddleware,
} from './common/security/security.middleware';

function gzipMiddleware(req: Request, res: Response, next: NextFunction) {
  const acceptEncoding = req.headers['accept-encoding'] || '';
  if (!acceptEncoding.includes('gzip')) {
    return next();
  }

  const origJson: (body?: unknown) => Response = res.json.bind(res) as (
    body?: unknown,
  ) => Response;
  res.json = ((body: unknown) => {
    const jsonStr = JSON.stringify(body);
    if (jsonStr.length < 1024) {
      return origJson(body);
    }
    gzip(Buffer.from(jsonStr), (err, compressed) => {
      if (err) return origJson(body);
      res.setHeader('Content-Encoding', 'gzip');
      res.setHeader('Vary', 'Accept-Encoding');
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Content-Length', String(compressed.length));
      res.send(compressed);
    });
    return res;
  }) as Response['json'];

  next();
}

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const redisService = app.get(RedisService, { strict: false });

  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(json({ limit: '4mb' }));
  app.use(urlencoded({ extended: true, limit: '4mb' }));
  app.use(securityHeadersMiddleware);
  app.use(createRateLimitMiddleware(redisService));
  if (
    process.env.ENABLE_APP_GZIP === 'true' ||
    process.env.NODE_ENV !== 'production'
  ) {
    app.use(gzipMiddleware);
  }

  const normalizeOriginEntry = (raw: string): string => {
    const trimmed = raw.trim().replace(/\/+$/, '');
    if (!trimmed) return '';
    if (/^https?:\/\//i.test(trimmed)) return trimmed.toLowerCase();
    if (trimmed.startsWith('localhost') || trimmed.startsWith('127.0.0.1')) {
      return `http://${trimmed.toLowerCase()}`;
    }
    return `https://${trimmed.toLowerCase()}`;
  };

  const corsOrigins = (process.env.FRONTEND_URL || 'http://localhost:3000')
    .split(',')
    .map(normalizeOriginEntry)
    .filter(Boolean);
  const exactOrigins = new Set(corsOrigins.filter((o) => !o.includes('*')));
  const wildcardRegexes = corsOrigins
    .filter((o) => o.includes('*'))
    .map(
      (pattern) =>
        new RegExp(
          `^${pattern
            .replace(/[.+?^${}()|[\]\\]/g, '\\$&')
            .replace(/\*/g, '[a-z0-9-]+')}$`,
          'i',
        ),
    );

  const isAllowedOrigin = (incoming: string): boolean => {
    const cleaned = incoming.trim().replace(/\/+$/, '').toLowerCase();
    if (exactOrigins.has(cleaned)) return true;
    return wildcardRegexes.some((re) => re.test(cleaned));
  };

  app.setGlobalPrefix('api');
  app.enableCors({
    origin: (
      origin: string | undefined,
      callback: (err: Error | null, allow?: boolean) => void,
    ) => {
      if (!origin) {
        callback(null, true);
        return;
      }
      callback(null, isAllowedOrigin(origin));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Accept',
      'Authorization',
      'Cache-Control',
      'x-webhook-secret',
      'x-oauth-bridge-secret',
    ],
  });

  app.useGlobalInterceptors(new ResponseInterceptor());
  app.useGlobalFilters(new GlobalExceptionFilter());

  app.useStaticAssets(
    join(process.cwd(), process.env.UPLOAD_DIR || 'uploads'),
    {
      prefix: '/uploads',
      maxAge: '7d',
      setHeaders: (res: Response) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
        res.setHeader('Content-Security-Policy', "default-src 'none'");
      },
    },
  );

  const port = Number(process.env.PORT) || 3001;
  await app.init();
  const server = app.getHttpServer();
  server.maxConnections = 4096;
  server.keepAliveTimeout = 65_000;
  server.headersTimeout = 66_000;
  await new Promise<void>((resolve) => {
    server.listen({ port, host: '0.0.0.0', backlog: 2048 }, () => resolve());
  });
  console.log(`ELlearn IELTS API running on http://localhost:${port}/api`);
}
void bootstrap();
