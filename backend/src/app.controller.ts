import {
  Controller,
  Get,
  Optional,
  ServiceUnavailableException,
} from '@nestjs/common';
import * as os from 'os';
import { AppService } from './app.service';
import { CacheService } from './common/cache/cache.service';
import { getApiErrorMetrics } from './common/filters/http-exception.filter';
import { RedisService } from './common/redis/redis.service';
import { PrismaService } from './prisma/prisma.service';

@Controller()
export class AppController {
  constructor(
    private readonly appService: AppService,
    private readonly prisma: PrismaService,
    private readonly cache: CacheService,
    @Optional() private readonly redis?: RedisService,
  ) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  @Get('ping')
  ping() {
    return { ok: true, service: 'ellearn-ielts', ts: Date.now() };
  }

  @Get('health')
  async health() {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      const mem = process.memoryUsage();
      const cpu = process.cpuUsage();
      return {
        status: 'ok',
        service: 'ellearn-ielts-api',
        db: 'connected',
        redis: this.redis?.getStatus() ?? 'fallback_memory',
        uptimeSec: Math.round(process.uptime()),
        cpu: {
          cores: os.cpus().length,
          loadAvg1m: Number(os.loadavg()[0].toFixed(2)),
          processCpuSec: Number(
            ((cpu.user + cpu.system) / 1_000_000).toFixed(2),
          ),
        },
        memoryMb: Math.round(mem.rss / 1024 / 1024),
        heapUsedMb: Math.round(mem.heapUsed / 1024 / 1024),
        cache: this.cache.stats(),
        apiErrors: getApiErrorMetrics(),
      };
    } catch {
      throw new ServiceUnavailableException({
        message: 'Cơ sở dữ liệu tạm thời không phản hồi',
        code: 'DB_UNAVAILABLE',
      });
    }
  }
}
