import { Activity, Zap } from "lucide-react";
import { connection } from "next/server";
import { SurfaceCard } from "@/components/ui/surface-card";
import { healthService } from "@/server/modules/health/health.service";

export async function DatabaseTelemetryPanel() {
  await connection();
  const health = await healthService.getSystemHealth();

  return (
    <SurfaceCard className="p-5">
      <div className="mb-4 flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <Activity
            className="h-4 w-4 text-[var(--brand-evergreen)]"
            aria-hidden="true"
          />
          Status koneksi database
        </div>
        <code className="font-mono text-xs text-[var(--ink-muted)]">
          GET /api/health
        </code>
      </div>

      <dl className="space-y-2.5 text-sm">
        <div className="flex items-center justify-between gap-4">
          <dt className="text-[var(--ink-muted)]">Database</dt>
          <dd className="font-mono text-xs font-medium">{health.dbName}</dd>
        </div>
        <div className="flex items-center justify-between gap-4">
          <dt className="text-[var(--ink-muted)]">Versi Server</dt>
          <dd className="font-mono text-xs font-medium">
            {health.version ?? "-"}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-4">
          <dt className="text-[var(--ink-muted)]">Topologi</dt>
          <dd className="font-mono text-xs font-medium">
            {health.replicaSet
              ? `Replica Set (${health.replicaSet})`
              : "Standalone"}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-4">
          <dt className="text-[var(--ink-muted)]">ACID Transaction</dt>
          <dd
            className={`font-mono text-xs font-semibold ${
              health.transactionsSupported
                ? "text-emerald-700"
                : "text-[var(--warn-amber)]"
            }`}
          >
            {health.transactionsSupported ? "SUPPORTED" : "REQUIRES rs0"}
          </dd>
        </div>
        <div className="flex items-start justify-between gap-4 pt-1">
          <dt className="text-[var(--ink-muted)]">Collections aktif</dt>
          <dd className="max-w-[220px] text-right font-mono text-xs">
            {health.existingCollections.length > 0
              ? health.existingCollections.join(", ")
              : "Belum dibuat (jalankan npm run db:init)"}
          </dd>
        </div>
      </dl>

      <div className="mt-4 border-t border-[var(--border-hairline)] pt-3.5">
        <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-primary)]">
          <Zap
            className="h-3.5 w-3.5 text-[var(--brand-evergreen)]"
            aria-hidden="true"
          />
          Redis Cache Layer (Opsional / Sementara)
        </div>
        <dl className="space-y-1.5 text-xs">
          <div className="flex items-center justify-between gap-4">
            <dt className="text-[var(--ink-muted)]">Status / PING</dt>
            <dd
              className={`font-mono font-semibold ${
                !health.redis.enabled
                  ? "text-[var(--ink-muted)]"
                  : health.redis.connected
                    ? "text-emerald-700"
                    : "text-[var(--warn-amber)]"
              }`}
            >
              {!health.redis.enabled
                ? "DISABLED"
                : health.redis.connected
                  ? `CONNECTED (${health.redis.ping ?? "PONG"})`
                  : "DISCONNECTED (FALLBACK)"}
            </dd>
          </div>
          {health.redis.host && health.redis.port ? (
            <div className="flex items-center justify-between gap-4">
              <dt className="text-[var(--ink-muted)]">Endpoint</dt>
              <dd className="truncate font-mono text-xs font-medium">
                {health.redis.host}:{health.redis.port}
              </dd>
            </div>
          ) : null}
          {health.redis.enabled ? (
            <div className="flex items-center justify-between gap-4">
              <dt className="text-[var(--ink-muted)]">Latensi</dt>
              <dd className="font-mono font-medium">
                {health.redis.latencyMs} ms
              </dd>
            </div>
          ) : null}
        </dl>
        <p className="mt-2 text-xs leading-relaxed text-[var(--ink-muted)]">
          Berfungsi sebagai Cache-Aside sementara dan dapat dimatikan kapan saja
          lewat <code className="font-mono">REDIS_ENABLED=false</code> tanpa
          mengubah query MongoDB.
        </p>
      </div>

      {!health.transactionsSupported && health.connected ? (
        <p className="mt-4 rounded-lg bg-[var(--surface-tint)] p-3 text-xs leading-relaxed text-[var(--ink-primary)]">
          Port 27017 lokal berjalan standalone. Untuk pengujian transaksi ACID
          Follow, jalankan{" "}
          <code className="font-mono font-medium">
            .\scripts\start-local-rs.ps1
          </code>{" "}
          atau <code className="font-mono font-medium">docker compose up -d</code>{" "}
          (Replica Set <code className="font-mono">rs0</code> di port 27018).
        </p>
      ) : null}

      {!health.connected && health.error ? (
        <p className="mt-4 rounded-lg bg-red-50 p-3 text-xs leading-relaxed text-red-900">
          {health.error}
        </p>
      ) : null}
    </SurfaceCard>
  );
}

export function DatabaseTelemetrySkeleton() {
  return (
    <SurfaceCard className="p-5">
      <div className="mb-4 flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <Activity
            className="h-4 w-4 text-[var(--brand-evergreen)]"
            aria-hidden="true"
          />
          Status koneksi database
        </div>
        <code className="font-mono text-xs text-[var(--ink-muted)]">
          GET /api/health
        </code>
      </div>
      <div className="space-y-3 text-xs text-[var(--ink-muted)]">
        Memuat telemetri MongoDB &amp; Redis...
      </div>
    </SurfaceCard>
  );
}
