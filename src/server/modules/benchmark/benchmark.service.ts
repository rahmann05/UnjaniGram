import type { Db } from "mongodb";
import { getDb } from "@/server/db/client";
import { dropBenchmarkIndexes, ensureAllIndexes } from "@/server/db/indexes";
import { parseObjectId } from "@/server/db/object-id";
import type {
  CollectionInspectorDto,
  ExplainComparisonReportDto,
  ExplainStatsSummaryDto,
} from "@/shared/types/dtos";
import { benchmarkRepository } from "./benchmark.repository";

/**
 * Pure MongoDB benchmark engine (bypasses Redis completely).
 * Serializes concurrent benchmark runs so dropIndexes() never races with another request.
 */
export class BenchmarkService {
  private runQueue: Promise<unknown> = Promise.resolve();

  constructor(private readonly targetDb?: Db) {}

  private enqueue<T>(task: () => Promise<T>): Promise<T> {
    const next = this.runQueue.then(task, task);
    this.runQueue = next.catch(() => undefined);
    return next;
  }

  async runHomeFeedExplainBenchmark(
    userId?: string,
    dbOverride?: Db
  ): Promise<ExplainComparisonReportDto> {
    return this.enqueue(async () => {
      const db = dbOverride ?? this.targetDb ?? (await getDb());
      const preferredOid = userId ? parseObjectId(userId) : undefined;
      const { followerId, followingIds } =
        await benchmarkRepository.resolveSampleFollowerWithTargets(
          db,
          preferredOid
        );

      await ensureAllIndexes(db);

      let beforeIndex: ExplainStatsSummaryDto;
      try {
        await dropBenchmarkIndexes(db);
        beforeIndex = await benchmarkRepository.explainHomeFeed(
          db,
          followingIds,
          10
        );
      } finally {
        await ensureAllIndexes(db);
      }

      const afterIndex = await benchmarkRepository.explainHomeFeed(
        db,
        followingIds,
        10
      );

      const docsReductionPercent =
        beforeIndex.totalDocsExamined > 0
          ? Number(
              (
                ((beforeIndex.totalDocsExamined -
                  afterIndex.totalDocsExamined) /
                  beforeIndex.totalDocsExamined) *
                100
              ).toFixed(2)
            )
          : 0;

      return {
        queryLabel: `Home Feed Top-10 (follower=${followerId.toHexString()}, following=${followingIds.length})`,
        beforeIndex,
        afterIndex,
        docsReductionPercent,
        timeDeltaMs:
          beforeIndex.executionTimeMillis - afterIndex.executionTimeMillis,
        ranAt: new Date().toISOString(),
      };
    });
  }

  async inspectCollectionsAndIndexes(
    dbOverride?: Db
  ): Promise<CollectionInspectorDto[]> {
    const db = dbOverride ?? this.targetDb ?? (await getDb());
    return benchmarkRepository.inspectCollections(db);
  }
}

export const benchmarkService = new BenchmarkService();
