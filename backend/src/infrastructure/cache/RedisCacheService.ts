import Redis from 'ioredis';
import { ICacheService } from '../../application/use-cases';
import { Logger } from '../logging/Logger';

export class RedisCacheService implements ICacheService {
  private readonly client: Redis;
  private readonly logger: Logger;
  private readonly keyPrefix: string;

  constructor(
    redisUrl: string,
    logger: Logger,
    keyPrefix: string = 'projectflow:',
  ) {
    this.client = new Redis(redisUrl, {
      maxRetriesPerRequest: 3,
      enableReadyCheck: true,
      retryStrategy: (times) => {
        const delay = Math.min(times * 50, 2000);
        return delay;
      },
    });

    this.logger = logger;
    this.keyPrefix = keyPrefix;

    this.client.on('connect', () => {
      this.logger.info('Redis connected successfully');
    });

    this.client.on('error', (error) => {
      this.logger.error('Redis connection error', { error: error.message });
    });
  }

  async get<T>(key: string): Promise<T | null> {
    try {
      const fullKey = this.buildKey(key);
      const data = await this.client.get(fullKey);

      if (!data) {
        this.logger.debug('Cache miss', { key: fullKey });
        return null;
      }

      this.logger.debug('Cache hit', { key: fullKey });
      return JSON.parse(data) as T;
    } catch (error) {
      this.logger.error('Cache get error', { key, error });
      return null; // Fail gracefully - continuar sin caché
    }
  }

  async set<T>(key: string, value: T, ttlSeconds: number): Promise<void> {
    try {
      const fullKey = this.buildKey(key);
      const serialized = JSON.stringify(value);

      await this.client.setex(fullKey, ttlSeconds, serialized);
      this.logger.debug('Cache set', { key: fullKey, ttl: ttlSeconds });
    } catch (error) {
      this.logger.error('Cache set error', { key, error });
      // Fail gracefully - la aplicación sigue funcionando sin caché
    }
  }

  async delete(key: string): Promise<void> {
    try {
      const fullKey = this.buildKey(key);
      await this.client.del(fullKey);
      this.logger.debug('Cache deleted', { key: fullKey });
    } catch (error) {
      this.logger.error('Cache delete error', { key, error });
    }
  }

  async invalidatePattern(pattern: string): Promise<void> {
    try {
      const fullPattern = this.buildKey(pattern);
      const keys = await this.client.keys(fullPattern);

      if (keys.length > 0) {
        await this.client.del(...keys);
        this.logger.info('Cache invalidated by pattern', {
          pattern: fullPattern,
          keysDeleted: keys.length,
        });
      }
    } catch (error) {
      this.logger.error('Cache invalidate pattern error', { pattern, error });
    }
  }

  async healthCheck(): Promise<boolean> {
    try {
      const result = await this.client.ping();
      return result === 'PONG';
    } catch {
      return false;
    }
  }

  async disconnect(): Promise<void> {
    await this.client.quit();
    this.logger.info('Redis disconnected');
  }

  private buildKey(key: string): string {
    return `${this.keyPrefix}${key}`;
  }
}
