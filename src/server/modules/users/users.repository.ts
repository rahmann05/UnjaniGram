import type { ClientSession, Db, Filter, ObjectId, WithId } from "mongodb";
import { getDb } from "@/server/db/client";
import { getCollections } from "@/server/db/collections";
import type { PostDoc, UserDoc } from "@/server/db/models";
import { escapeMongoRegex } from "@/shared/utils/hashtags";

export interface UserQueryOptions {
  session?: ClientSession;
  db?: Db;
}

export class UsersRepository {
  private async resolveDb(db?: Db): Promise<Db> {
    return db ?? (await getDb());
  }

  async findById(
    userId: ObjectId,
    options: UserQueryOptions = {}
  ): Promise<WithId<UserDoc> | null> {
    const { users } = getCollections(await this.resolveDb(options.db));
    return users.findOne({ _id: userId }, { session: options.session });
  }

  async findByUsername(
    username: string,
    options: UserQueryOptions = {}
  ): Promise<WithId<UserDoc> | null> {
    const { users } = getCollections(await this.resolveDb(options.db));
    return users.findOne(
      { username: username.trim().toLowerCase() },
      { session: options.session }
    );
  }

  async listPaginated(
    params: { page: number; pageSize: number; search?: string },
    options: UserQueryOptions = {}
  ): Promise<{ items: WithId<UserDoc>[]; totalItems: number }> {
    const { users } = getCollections(await this.resolveDb(options.db));
    const filter: Filter<UserDoc> = {};

    if (params.search && params.search.trim().length > 0) {
      const escaped = escapeMongoRegex(params.search.trim());
      filter.$or = [
        { username: { $regex: escaped, $options: "i" } },
        { fullName: { $regex: escaped, $options: "i" } },
        { faculty: { $regex: escaped, $options: "i" } },
      ];
    }

    const skip = (params.page - 1) * params.pageSize;
    const [items, totalItems] = await Promise.all([
      users
        .find(filter)
        .sort({ isVerified: -1, "stats.followersCount": -1, username: 1 })
        .skip(skip)
        .limit(params.pageSize)
        .toArray(),
      users.countDocuments(filter),
    ]);

    return { items, totalItems };
  }

  async listAllPersonas(
    options: UserQueryOptions = {}
  ): Promise<WithId<UserDoc>[]> {
    const { users } = getCollections(await this.resolveDb(options.db));
    return users
      .find({})
      .sort({ isVerified: -1, "stats.followersCount": -1, username: 1 })
      .limit(50)
      .toArray();
  }

  async findRecentPostsByAuthor(
    authorId: ObjectId,
    limit = 10,
    options: UserQueryOptions = {}
  ): Promise<WithId<PostDoc>[]> {
    const { posts } = getCollections(await this.resolveDb(options.db));
    return posts
      .find({ authorId })
      .sort({ createdAt: -1 })
      .limit(limit)
      .toArray();
  }

  async insertUser(
    doc: UserDoc,
    options: UserQueryOptions = {}
  ): Promise<WithId<UserDoc>> {
    const { users } = getCollections(await this.resolveDb(options.db));
    const result = await users.insertOne(doc, { session: options.session });
    return { ...doc, _id: result.insertedId };
  }

  async adjustFollowStat(
    userId: ObjectId,
    field: "followersCount" | "followingCount",
    delta: number,
    now: Date,
    options: UserQueryOptions = {}
  ): Promise<void> {
    const { users } = getCollections(await this.resolveDb(options.db));
    const path = `stats.${field}`;
    await users.updateOne(
      { _id: userId },
      [
        {
          $set: {
            [path]: { $max: [0, { $add: [`$${path}`, delta] }] },
            updatedAt: now,
          },
        },
      ],
      { session: options.session }
    );
  }

  async adjustPostsCount(
    userId: ObjectId,
    delta: number,
    now: Date,
    options: UserQueryOptions = {}
  ): Promise<void> {
    const { users } = getCollections(await this.resolveDb(options.db));
    await users.updateOne(
      { _id: userId },
      [
        {
          $set: {
            "stats.postsCount": {
              $max: [0, { $add: ["$stats.postsCount", delta] }],
            },
            updatedAt: now,
          },
        },
      ],
      { session: options.session }
    );
  }
}

export const usersRepository = new UsersRepository();
