import { connection } from "next/server";
import { StatusPill } from "@/components/ui/status-pill";
import { healthService } from "@/server/modules/health/health.service";

export async function HeaderDbStatus() {
  await connection();
  const health = await healthService.getSystemHealth();

  const redisTone = !health.redis.enabled
    ? "neutral"
    : health.redis.connected
      ? "success"
      : "warning";

  const redisLabel = !health.redis.enabled
    ? "Redis nonaktif"
    : health.redis.connected
      ? `Redis ${health.redis.ping ?? "OK"} (${health.redis.latencyMs} ms)`
      : "Redis terputus (fallback DB)";

  return (
    <>
      <StatusPill tone={health.connected ? "success" : "danger"} withDot>
        {health.connected
          ? `MongoDB ${health.version ?? ""} (${health.latencyMs} ms)`
          : "MongoDB tidak terhubung"}
      </StatusPill>
      <StatusPill tone={health.transactionsSupported ? "success" : "warning"}>
        {health.transactionsSupported
          ? `Replica Set ${health.replicaSet} (ACID siap)`
          : "Standalone (aktifkan rs0 untuk ACID)"}
      </StatusPill>
      <StatusPill tone={redisTone} withDot={health.redis.enabled}>
        {redisLabel}
      </StatusPill>
    </>
  );
}

export function HeaderDbStatusSkeleton() {
  return (
    <>
      <StatusPill tone="neutral" withDot>
        Memeriksa MongoDB...
      </StatusPill>
      <StatusPill tone="neutral">Memeriksa topologi...</StatusPill>
      <StatusPill tone="neutral">Memeriksa Redis...</StatusPill>
    </>
  );
}
