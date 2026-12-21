import dotenv from "dotenv";
import { closeRedisClient } from "../src/server/cache/redis.client";
import { closeMongoClient } from "../src/server/db/client";
import { healthService } from "../src/server/modules/health/health.service";

dotenv.config({ path: ".env.local" });
dotenv.config({ path: ".env" });

async function main() {
  const health = await healthService.getSystemHealth();

  console.log("=== UnjaniGram MongoDB Connection Check ===");
  console.table({
    connected: health.connected,
    version: health.version ?? "-",
    dbName: health.dbName,
    replicaSet: health.replicaSet ?? "standalone (none)",
    transactionsSupported: health.transactionsSupported,
    latencyMs: health.latencyMs,
    collections:
      health.existingCollections.length > 0
        ? health.existingCollections.join(", ")
        : "(kosong — siap untuk db:init)",
  });

  console.log("=== UnjaniGram Redis Cache Check ===");
  console.table({
    enabled: health.redis.enabled,
    connected: health.redis.connected,
    host: health.redis.host ?? "-",
    port: health.redis.port ?? "-",
    ping: health.redis.ping ?? "-",
    latencyMs: health.redis.latencyMs,
    error: health.redis.error ?? "-",
  });

  if (!health.connected) {
    console.error("Gagal terhubung ke MongoDB:", health.error);
    process.exitCode = 1;
  } else if (!health.transactionsSupported) {
    console.warn(
      "\n[Catatan ACID] MongoDB berjalan dalam mode standalone.\n" +
        "Untuk mengaktifkan Multi-Document ACID Transactions (Replica Set rs0):\n" +
        "  • Native Windows : .\\scripts\\start-local-rs.ps1\n" +
        "  • Docker Compose : docker compose up -d\n" +
        "Lalu aktifkan MONGODB_URI port 27018 pada .env.local.\n"
    );
  }
}

main()
  .catch((error) => {
    console.error("Unexpected error saat memeriksa DB:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await Promise.all([closeMongoClient(), closeRedisClient()]);
  });
