import { expect, test } from "vitest";
import type { HealthRepository } from "@/server/modules/health/health.repository";
import { HealthService } from "@/server/modules/health/health.service";

process.env.MONGODB_URI = "mongodb://127.0.0.1:27018/unjanigram";

const redis = { enabled: false, connected: false, host: null, port: null, latencyMs: 0, ping: null };
const service = (repository: Partial<HealthRepository>) => new HealthService(repository as HealthRepository);

test("status database dilaporkan saat terhubung", async () => {
  const health = await service({
    probeDatabase: async () => ({ version: "8.0", replicaSet: "rs0", existingCollections: ["users"], latencyMs: 3 }),
    probeRedis: async () => redis,
  }).getSystemHealth();

  expect(health).toMatchObject({ connected: true, transactionsSupported: true, existingCollections: ["users"] });
});

test("gangguan database dan Redis tidak membuat halaman gagal", async () => {
  const health = await service({
    probeDatabase: async () => { throw new Error("ECONNREFUSED"); },
    probeRedis: async () => { throw new Error("mati"); },
  }).getSystemHealth();

  expect(health).toMatchObject({ connected: false, error: "ECONNREFUSED", redis: { connected: false } });
});
