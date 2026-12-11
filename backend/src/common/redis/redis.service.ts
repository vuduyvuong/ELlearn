import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import Redis from 'ioredis';

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private client: Redis | null = null;
  private connected = false;

  onModuleInit(): void {
    const url = process.env.REDIS_URL?.trim();
    if (!url) return;

    try {
      this.client = new Redis(url, {
        maxRetriesPerRequest: 1,
        enableOfflineQueue: false,
        connectTimeout: 2000,
        lazyConnect: true,
        retryStrategy: (times) => (times > 2 ? null : 1500),
      });

      this.client.on('ready', () => {
        this.connected = true;
        this.logger.log('Redis connected');
      });
      this.client.on('error', () => {
        this.connected = false;
      });
      this.client.on('end', () => {
        this.connected = false;
      });
      void this.client.connect().catch(() => {
        this.connected = false;
      });
    } catch {
      this.connected = false;
    }
  }

  async onModuleDestroy(): Promise<void> {
    if (this.client) {
      try {
        await this.client.quit();
      } catch {
        this.client.disconnect();
      }
      this.client = null;
      this.connected = false;
    }
  }

  isConnected(): boolean {
    return this.connected && this.client !== null;
  }

  getStatus(): 'connected' | 'fallback_memory' {
    return this.isConnected() ? 'connected' : 'fallback_memory';
  }

  async get(key: string): Promise<string | null> {
    if (!this.isConnected() || !this.client) return null;
    try {
      return await this.client.get(key);
    } catch {
      return null;
    }
  }

  async set(key: string, value: string, ttlSec?: number): Promise<boolean> {
    if (!this.isConnected() || !this.client) return false;
    try {
      if (ttlSec && ttlSec > 0) {
        await this.client.set(key, value, 'EX', ttlSec);
      } else {
        await this.client.set(key, value);
      }
      return true;
    } catch {
      return false;
    }
  }

  async del(key: string): Promise<void> {
    if (!this.isConnected() || !this.client) return;
    try {
      await this.client.del(key);
    } catch {
      // ignore
    }
  }

  async incrWithTtl(key: string, ttlSec: number): Promise<number | null> {
    if (!this.isConnected() || !this.client) return null;
    try {
      const count = await this.client.incr(key);
      if (count === 1) {
        await this.client.expire(key, ttlSec);
      }
      return count;
    } catch {
      return null;
    }
  }
}
