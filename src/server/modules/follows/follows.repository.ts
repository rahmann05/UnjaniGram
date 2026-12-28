import type { ClientSession, Db, ObjectId, WithId } from "mongodb";
import { getDb } from "@/server/db/client";
import { getCollections } from "@/server/db/collections";
import type { FollowDoc } from "@/server/db/models";

export interface FollowQueryOptions {
  session?: ClientSession;
  db?: Db;
}

export class FollowsRepository {
  private async resolveDb(db?: Db): Promise<Db> {
    return db ?? (await getDb());
  }

  async insertFollow(
    followerId: ObjectId,
    followingId: ObjectId,
    createdAt: Date,
    options: FollowQueryOptions = {}
  ): Promise<WithId<FollowDoc>> {
    const { follows } = getCollections(await this.resolveDb(options.db));
    const doc: FollowDoc = { followerId, followingId, createdAt };
    const result = await follows.insertOne(doc, { session: options.session });
    return { ...doc, _id: result.insertedId };
  }

  async deleteFollow(
    followerId: ObjectId,
    followingId: ObjectId,
    options: FollowQueryOptions = {}
  ): Promise<number> {
    const { follows } = getCollections(await this.resolveDb(options.db));
    const result = await follows.deleteOne(
      { followerId, followingId },
      { session: options.session }
    );
    return result.deletedCount;
  }

  async existsPair(
    followerId: ObjectId,
    followingId: ObjectId,
    options: FollowQueryOptions = {}
  ): Promise<boolean> {
    const { follows } = getCollections(await this.resolveDb(options.db));
    const existing = await follows.findOne(
      { followerId, followingId },
      { projection: { _id: 1 }, session: options.session }
    );
    return Boolean(existing);
  }

  async findFollowedTargetIds(
    followerId: ObjectId,
    targetIds: ObjectId[],
    options: FollowQueryOptions = {}
  ): Promise<Set<string>> {
    const result = new Set<string>();
    if (targetIds.length === 0) return result;
    const { follows } = getCollections(await this.resolveDb(options.db));
    const relations = await follows
      .find(
        { followerId, followingId: { $in: targetIds } },
        { projection: { _id: 0, followingId: 1 }, session: options.session }
      )
      .toArray();
    for (const rel of relations) {
      result.add(rel.followingId.toHexString());
    }
    return result;
  }
}

export const followsRepository = new FollowsRepository();
