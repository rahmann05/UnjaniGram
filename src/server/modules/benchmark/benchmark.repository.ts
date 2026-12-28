import type { Db, Document, ObjectId } from "mongodb";
import { getCollections } from "@/server/db/collections";
import { BadRequestError, NotFoundError } from "@/server/http/errors";
import { COLLECTIONS } from "@/shared/constants/domain.constants";
import type {
  CollectionInspectorDto,
  ExplainStatsSummaryDto,
} from "@/shared/types/dtos";

interface PlanScanInfo {
  stage: string;
  indexName: string | null;
}

// Traverse MongoDB 8/9 winningPlan recursively (handles inputStage, inputStages[], queryPlan, $cursor).
function extractPlanScan(node: unknown): PlanScanInfo {
  if (!node || typeof node !== "object") {
    return { stage: "UNKNOWN", indexName: null };
  }

  const record = node as Record<string, unknown>;
  const stage = typeof record.stage === "string" ? record.stage : "";
  if (stage === "IXSCAN") {
    return {
      stage: "IXSCAN",
      indexName:
        typeof record.indexName === "string" ? record.indexName : null,
    };
  }
  if (stage === "COLLSCAN") {
    return { stage: "COLLSCAN", indexName: null };
  }

  if (record.queryPlan) {
    const found = extractPlanScan(record.queryPlan);
    if (found.stage !== "UNKNOWN") return found;
  }

  if (record.inputStage) {
    const found = extractPlanScan(record.inputStage);
    if (found.stage !== "UNKNOWN") return found;
  }

  if (Array.isArray(record.inputStages)) {
    for (const child of record.inputStages) {
      const found = extractPlanScan(child);
      if (found.stage !== "UNKNOWN") return found;
    }
  }

  if (Array.isArray(record.stages)) {
    for (const child of record.stages) {
      if (child && typeof child === "object" && "$cursor" in child) {
        const cursor = (child as Record<string, unknown>).$cursor as
          | Record<string, unknown>
          | undefined;
        const found = extractPlanScan(cursor?.queryPlanner);
        if (found.stage !== "UNKNOWN") return found;
      }
    }
  }

  if (record.winningPlan) {
    return extractPlanScan(record.winningPlan);
  }

  return { stage: stage || "UNKNOWN", indexName: null };
}

export class BenchmarkRepository {
  async resolveSampleFollowerWithTargets(
    db: Db,
    preferredUserId?: ObjectId
  ): Promise<{ followerId: ObjectId; followingIds: ObjectId[] }> {
    const { users, follows } = getCollections(db);

    if (preferredUserId) {
      const user = await users.findOne(
        { _id: preferredUserId },
        { projection: { _id: 1 } }
      );
      if (!user) {
        throw new NotFoundError(
          "USER_NOT_FOUND",
          "Akun pengguna uji tidak ditemukan."
        );
      }

      const targetDocs = await follows
        .find(
          { followerId: preferredUserId },
          { projection: { _id: 0, followingId: 1 } }
        )
        .toArray();
      if (targetDocs.length === 0) {
        throw new BadRequestError(
          "NO_FOLLOWING_TARGETS",
          "Akun uji belum mengikuti siapa pun. Ikuti beberapa akun terlebih dahulu."
        );
      }

      return {
        followerId: preferredUserId,
        followingIds: targetDocs.map((doc) => doc.followingId),
      };
    }

    const topFollower = await follows
      .aggregate<{ _id: ObjectId; count: number }>([
        { $group: { _id: "$followerId", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 1 },
      ])
      .toArray();

    if (topFollower.length === 0) {
      throw new BadRequestError(
        "EMPTY_SOCIAL_GRAPH",
        "Graf sosial follows masih kosong. Jalankan db:seed terlebih dahulu."
      );
    }

    const followerId = topFollower[0]._id;
    const targetDocs = await follows
      .find({ followerId }, { projection: { _id: 0, followingId: 1 } })
      .toArray();

    return {
      followerId,
      followingIds: targetDocs.map((doc) => doc.followingId),
    };
  }

  async explainHomeFeed(
    db: Db,
    followingIds: ObjectId[],
    limit = 10
  ): Promise<ExplainStatsSummaryDto> {
    const explain = (await db
      .collection(COLLECTIONS.POSTS)
      .find({ authorId: { $in: followingIds } })
      .sort({ createdAt: -1 })
      .limit(limit)
      .explain("executionStats")) as Document;

    const queryPlanner = (explain.queryPlanner ?? {}) as Record<string, unknown>;
    const executionStats = (explain.executionStats ?? {}) as Record<
      string,
      unknown
    >;
    const scan = extractPlanScan(queryPlanner.winningPlan ?? explain);

    return {
      stage: scan.stage,
      indexName: scan.indexName,
      executionTimeMillis:
        typeof executionStats.executionTimeMillis === "number"
          ? executionStats.executionTimeMillis
          : 0,
      totalDocsExamined:
        typeof executionStats.totalDocsExamined === "number"
          ? executionStats.totalDocsExamined
          : 0,
      totalKeysExamined:
        typeof executionStats.totalKeysExamined === "number"
          ? executionStats.totalKeysExamined
          : 0,
      nReturned:
        typeof executionStats.nReturned === "number"
          ? executionStats.nReturned
          : 0,
      winningPlan: queryPlanner.winningPlan as
        | Record<string, unknown>
        | undefined,
    };
  }

  async inspectCollections(db: Db): Promise<CollectionInspectorDto[]> {
    const listed = await db.listCollections().toArray();
    const listedMap = new Map(listed.map((col) => [col.name, col]));

    const results: CollectionInspectorDto[] = [];
    for (const name of Object.values(COLLECTIONS)) {
      const colInfo = listedMap.get(name) as
        | { options?: { validator?: Document; validationLevel?: string } }
        | undefined;
      const collection = db.collection(name);
      const [documentCount, rawIndexes] = await Promise.all([
        collection.countDocuments(),
        colInfo ? collection.indexes() : Promise.resolve([]),
      ]);

      results.push({
        name,
        documentCount,
        hasStrictValidator: Boolean(
          colInfo?.options?.validator &&
            colInfo?.options?.validationLevel === "strict"
        ),
        indexes: rawIndexes.map((idx) => ({
          name: String(idx.name ?? ""),
          key: (idx.key ?? {}) as Record<string, number | string>,
          unique: idx.unique ? true : undefined,
          sparse: idx.sparse ? true : undefined,
          expireAfterSeconds:
            typeof idx.expireAfterSeconds === "number"
              ? idx.expireAfterSeconds
              : undefined,
        })),
      });
    }

    return results;
  }
}

export const benchmarkRepository = new BenchmarkRepository();
