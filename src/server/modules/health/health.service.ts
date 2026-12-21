import { getServerEnv } from "@/server/config/env";
import type { DatabaseHealthDto } from "@/shared/types/dtos";
import { mapErrorToHealthDto, mapProbeToHealthDto } from "./health.mapper";
import {
  healthRepository,
  type HealthRepository,
  type RawRedisProbe,
} from "./health.repository";

const DISABLED_REDIS_FALLBACK: RawRedisProbe = {
  enabled: false,
  connected: false,
  host: null,
  port: null,
  latencyMs: 0,
  ping: null,
};

export class HealthService {
  constructor(private readonly repository: HealthRepository = healthRepository) {}

  async getSystemHealth(): Promise<DatabaseHealthDto> {
    const { MONGODB_DB_NAME } = getServerEnv();
    const startedAt = performance.now();

    const [mongoResult, redisProbe] = await Promise.all([
      this.repository
        .probeDatabase()
        .then((probe) => ({ ok: true as const, probe }))
        .catch((error: unknown) => ({ ok: false as const, error })),
      this.repository.probeRedis().catch(() => DISABLED_REDIS_FALLBACK),
    ]);

    if (mongoResult.ok) {
      return mapProbeToHealthDto(MONGODB_DB_NAME, mongoResult.probe, redisProbe);
    }

    const latencyMs = Math.round(performance.now() - startedAt);
    return mapErrorToHealthDto(
      MONGODB_DB_NAME,
      latencyMs,
      mongoResult.error,
      redisProbe
    );
  }
}

export const healthService = new HealthService();
