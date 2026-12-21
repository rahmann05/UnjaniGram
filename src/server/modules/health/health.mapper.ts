import type { DatabaseHealthDto, RedisHealthDto } from "@/shared/types/dtos";
import type { RawDatabaseProbe, RawRedisProbe } from "./health.repository";

export function mapRedisProbeToDto(probe: RawRedisProbe): RedisHealthDto {
  return {
    enabled: probe.enabled,
    connected: probe.connected,
    host: probe.host,
    port: probe.port,
    latencyMs: probe.latencyMs,
    ping: probe.ping,
    ...(probe.error ? { error: probe.error } : {}),
  };
}

export function mapProbeToHealthDto(
  dbName: string,
  probe: RawDatabaseProbe,
  redisProbe: RawRedisProbe
): DatabaseHealthDto {
  return {
    connected: true,
    version: probe.version,
    dbName,
    replicaSet: probe.replicaSet,
    transactionsSupported: Boolean(probe.replicaSet),
    existingCollections: probe.existingCollections,
    latencyMs: probe.latencyMs,
    redis: mapRedisProbeToDto(redisProbe),
  };
}

export function mapErrorToHealthDto(
  dbName: string,
  latencyMs: number,
  error: unknown,
  redisProbe: RawRedisProbe
): DatabaseHealthDto {
  return {
    connected: false,
    version: null,
    dbName,
    replicaSet: null,
    transactionsSupported: false,
    existingCollections: [],
    latencyMs,
    error: error instanceof Error ? error.message : "Gagal terhubung ke MongoDB.",
    redis: mapRedisProbeToDto(redisProbe),
  };
}
