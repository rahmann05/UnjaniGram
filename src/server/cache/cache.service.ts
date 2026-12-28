import { getRedisClient } from "./redis.client";

export interface RememberResult<T> {
  data: T;
  cacheHit: boolean;
}

/**
 * Pluggable Cache-Aside Service (SRP).
 * Apabila Redis dinonaktifkan (`REDIS_ENABLED=false`) atau mengalami gangguan jaringan,
 * seluruh operasi akan fallback secara aman ke sumber data utama (MongoDB) tanpa menghentikan aplikasi.
 */
export class CacheService {
  async getString(key: string): Promise<string | null> {
    try {
      const client = await getRedisClient();
      if (!client) return null;
      return await client.get(key);
    } catch (error) {
      console.warn(
        "[CACHE_GET_FALLBACK]",
        key,
        error instanceof Error ? error.message : error
      );
      return null;
    }
  }

  async setString(
    key: string,
    value: string,
    ttlSeconds?: number
  ): Promise<boolean> {
    try {
      const client = await getRedisClient();
      if (!client) return false;
      if (ttlSeconds && ttlSeconds > 0) {
        await client.set(key, value, { EX: ttlSeconds });
      } else {
        await client.set(key, value);
      }
      return true;
    } catch (error) {
      console.warn(
        "[CACHE_SET_FALLBACK]",
        key,
        error instanceof Error ? error.message : error
      );
      return false;
    }
  }

  async getJson<T>(key: string): Promise<T | null> {
    const raw = await this.getString(key);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  }

  async setJson<T>(
    key: string,
    value: T,
    ttlSeconds: number
  ): Promise<boolean> {
    return this.setString(key, JSON.stringify(value), ttlSeconds);
  }

  async del(keys: string | string[]): Promise<void> {
    try {
      const client = await getRedisClient();
      if (!client) return;
      await client.del(keys);
    } catch (error) {
      console.warn(
        "[CACHE_DEL_FALLBACK]",
        error instanceof Error ? error.message : error
      );
    }
  }

  async delByPrefix(prefix: string): Promise<void> {
    try {
      const client = await getRedisClient();
      if (!client) return;
      const keys: string[] = [];
      for await (const key of client.scanIterator({
        MATCH: `${prefix}*`,
        COUNT: 100,
      })) {
        if (Array.isArray(key)) {
          keys.push(...key);
        } else {
          keys.push(key);
        }
      }
      if (keys.length > 0) {
        await client.del(keys);
      }
    } catch (error) {
      console.warn(
        "[CACHE_DEL_PREFIX_FALLBACK]",
        prefix,
        error instanceof Error ? error.message : error
      );
    }
  }

  async remember<T>(
    key: string,
    ttlSeconds: number,
    fetcher: () => Promise<T>
  ): Promise<RememberResult<T>> {
    const cached = await this.getJson<T>(key);
    if (cached !== null) {
      return { data: cached, cacheHit: true };
    }

    const fresh = await fetcher();
    await this.setJson(key, fresh, ttlSeconds);
    return { data: fresh, cacheHit: false };
  }
}

export const cacheService = new CacheService();
