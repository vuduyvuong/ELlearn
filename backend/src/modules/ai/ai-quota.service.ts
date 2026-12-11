import {
  HttpException,
  HttpStatus,
  Injectable,
  Optional,
} from '@nestjs/common';
import type { AuthUser } from '../../common/decorators/current-user.decorator';
import { RedisService } from '../../common/redis/redis.service';
import { hasProAccess } from '../../common/utils/access';

@Injectable()
export class AiQuotaService {
  private readonly memCounters = new Map<string, number>();

  constructor(@Optional() private readonly redis?: RedisService) {}

  private todayKey(): string {
    return new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10);
  }

  getLimits(user?: AuthUser | null) {
    const pro = hasProAccess(user);
    const freeLimit = Number(process.env.AI_DAILY_LIMIT_FREE) || 30;
    const proLimit = Number(process.env.AI_DAILY_LIMIT_PRO) || 300;
    const guestLimit = 12;
    return {
      dailyLimit: !user ? guestLimit : pro ? proLimit : freeLimit,
      globalLimit: Number(process.env.AI_GLOBAL_DAILY_LIMIT) || 5000,
    };
  }

  async getStatus(user: AuthUser | undefined, ip: string) {
    const day = this.todayKey();
    const { dailyLimit } = this.getLimits(user);
    const key = `aiq:${day}:${user?.id ?? `ip:${ip}`}`;
    const used = await this.readCounter(key);
    return {
      used,
      limit: dailyLimit,
      remaining: Math.max(0, dailyLimit - used),
      resetAt: `${day}T23:59:59+07:00`,
    };
  }

  async consume(user: AuthUser | undefined, ip: string): Promise<void> {
    const day = this.todayKey();
    const { dailyLimit, globalLimit } = this.getLimits(user);
    const userKey = `aiq:${day}:${user?.id ?? `ip:${ip}`}`;
    const globalKey = `aiq:${day}:global`;

    const [used, globalUsed] = await Promise.all([
      this.incrCounter(userKey),
      this.incrCounter(globalKey),
    ]);

    if (globalUsed > globalLimit) {
      throw new HttpException(
        {
          message:
            'Hệ thống AI đang phục vụ hết hạn mức ngày hôm nay. Vui lòng thử lại vào ngày mai.',
          code: 'AI_GLOBAL_QUOTA_EXCEEDED',
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    if (used > dailyLimit) {
      throw new HttpException(
        {
          message: `Bạn đã dùng hết ${dailyLimit} lượt Coach Oliver AI hôm nay. Nâng cấp ELlearn Pro hoặc quay lại vào ngày mai nhé!`,
          code: 'AI_QUOTA_EXCEEDED',
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }

  private async readCounter(key: string): Promise<number> {
    if (this.redis?.isConnected()) {
      const val = await this.redis.get(key);
      return val ? Number(val) || 0 : 0;
    }
    return this.memCounters.get(key) ?? 0;
  }

  private async incrCounter(key: string): Promise<number> {
    if (this.redis?.isConnected()) {
      const val = await this.redis.incrWithTtl(key, 86_400);
      if (val !== null) return val;
    }
    const next = (this.memCounters.get(key) ?? 0) + 1;
    this.memCounters.set(key, next);
    return next;
  }
}
