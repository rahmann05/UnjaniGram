import { getRedisClient } from "@/server/cache/redis.client";
import { getServerEnv, isRedisConfigured } from "@/server/config/env";
import { getDb } from "@/server/db/client";

export interface RawDatabaseProbe {
  version: string | null;
  replicaSet: string | null;
  existingCollections: string[];
  latencyMs: number;
}

export interface RawRedisProbe {
  enabled: boolean;
  connected: boolean;
  host: string | null;
  port: number | null;
  latencyMs: number;
  ping: string | null;
  error?: string;
}

export class HealthRepository {
  async probeDatabase(): Promise<RawDatabaseProbe> {
    const startedAt = performance.now();
    const db = await getDb();

    const [hello, buildInfo, collections] = await Promise.all([
      db.command({ hello: 1 }),
      db.admin().command({ buildInfo: 1 }),
      db.listCollections({}, { nameOnly: true }).toArray(),
    ]);

    return {
      version: typeof buildInfo.version === "string" ? buildInfo.version : null,
      replicaSet: typeof hello.setName === "string" ? hello.setName : null,
      existingCollections: collections.map((col) => col.name).sort(),
      latencyMs: Math.round(performance.now() - startedAt),
    };
  }

  async probeRedis(): Promise<RawRedisProbe> {
    const env = getServerEnv();
    if (!isRedisConfigured(env)) {
      return {
        enabled: false,
        connected: false,
        host: null,
        port: null,
        latencyMs: 0,
        ping: null,
      };
    }

    const startedAt = performance.now();
    try {
      const client = await getRedisClient();
      if (!client) {
        return {
          enabled: false,
          connected: false,
          host: null,
          port: null,
          latencyMs: 0,
          ping: null,
        };
      }

      const ping = await client.ping();
      return {
        enabled: true,
        connected: true,
        host: env.REDIS_HOST ?? null,
        port: env.REDIS_PORT ?? null,
        latencyMs: Math.round(performance.now() - startedAt),
        ping,
      };
    } catch (error) {
      return {
        enabled: true,
        connected: false,
        host: env.REDIS_HOST ?? null,
        port: env.REDIS_PORT ?? null,
        latencyMs: Math.round(performance.now() - startedAt),
        ping: null,
        error:
          error instanceof Error ? error.message : "Gagal terhubung ke Redis.",
      };
    }
  }
}

export const healthRepository = new HealthRepository();
