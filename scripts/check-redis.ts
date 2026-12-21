import dotenv from "dotenv";
import { closeRedisClient, getRedisClient } from "../src/server/cache/redis.client";
import { getServerEnv, isRedisConfigured } from "../src/server/config/env";

dotenv.config({ path: ".env.local" });
dotenv.config({ path: ".env" });

async function main() {
  const env = getServerEnv();
  if (!isRedisConfigured(env)) {
    console.warn(
      "Redis tidak aktif atau belum dikonfigurasi (set REDIS_ENABLED=true, REDIS_HOST, dan REDIS_PORT di .env.local)."
    );
    process.exitCode = 1;
    return;
  }

  const startedAt = performance.now();
  const client = await getRedisClient();
  if (!client) {
    throw new Error("Redis client mengembalikan null.");
  }

  const ping = await client.ping();
  await client.set("foo", "bar", { EX: 60 });
  const result = await client.get("foo");
  const latencyMs = Math.round(performance.now() - startedAt);

  console.log("=== UnjaniGram Redis Connection Check ===");
  console.table({
    connected: true,
    host: env.REDIS_HOST,
    port: env.REDIS_PORT,
    ping,
    testKeyFoo: result,
    roundtripLatencyMs: latencyMs,
  });

  if (result !== "bar") {
    console.error(`Verifikasi SET/GET gagal: diharapkan 'bar', diterima '${result}'`);
    process.exitCode = 1;
  }
}

main()
  .catch((error) => {
    console.error("Gagal terhubung ke Redis:", error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeRedisClient();
  });
