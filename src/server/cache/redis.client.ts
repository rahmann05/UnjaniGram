import { createClient, type RedisClientOptions } from "redis";
import { getServerEnv, isRedisConfigured, type ServerEnv } from "@/server/config/env";

export function buildRedisClientOptions(
  env: ServerEnv = getServerEnv()
): RedisClientOptions {
  const socketOptions = {
    host: env.REDIS_HOST,
    port: env.REDIS_PORT,
    connectTimeout: 5000,
    reconnectStrategy: (retries: number) =>
      retries > 2 ? false : Math.min(retries * 200, 1000),
  };

  if (env.REDIS_PASSWORD) {
    return {
      username: env.REDIS_USERNAME,
      password: env.REDIS_PASSWORD,
      socket: socketOptions,
    };
  }

  return { socket: socketOptions };
}

function buildRedisClient() {
  return createClient(buildRedisClientOptions());
}

export type RedisAppClient = ReturnType<typeof buildRedisClient>;

declare global {
  var __redisClientPromise: Promise<RedisAppClient> | undefined;
}

export async function getRedisClient(): Promise<RedisAppClient | null> {
  const env = getServerEnv();
  if (!isRedisConfigured(env)) {
    return null;
  }

  if (globalThis.__redisClientPromise) {
    try {
      const existing = await globalThis.__redisClientPromise;
      if (existing.isOpen) {
        return existing;
      }
    } catch {
      globalThis.__redisClientPromise = undefined;
    }
    globalThis.__redisClientPromise = undefined;
  }

  const client = buildRedisClient();
  client.on("error", (err) => {
    console.warn("[REDIS_CLIENT_ERROR]", err instanceof Error ? err.message : err);
  });

  const connectPromise = client
    .connect()
    .then(() => client)
    .catch(async (error) => {
      globalThis.__redisClientPromise = undefined;
      if (client.isOpen) {
        await client.quit().catch(() => undefined);
      }
      throw error;
    });

  globalThis.__redisClientPromise = connectPromise;
  return connectPromise;
}

export async function closeRedisClient(): Promise<void> {
  if (!globalThis.__redisClientPromise) return;
  try {
    const client = await globalThis.__redisClientPromise;
    if (client.isOpen) {
      await client.quit();
    }
  } finally {
    globalThis.__redisClientPromise = undefined;
  }
}
