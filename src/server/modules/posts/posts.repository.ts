import type { ClientSession, Db, Filter, ObjectId, WithId } from "mongodb";
import { getDb } from "@/server/db/client";
import { getCollections } from "@/server/db/collections";
import type { EmbeddedComment, PostDoc } from "@/server/db/models";
import { RECENT_COMMENTS_LIMIT } from "@/shared/constants/domain.constants";

export interface PostQueryOptions {
  session?: ClientSession;
  db?: Db;
}

export class PostsRepository {
  private async resolveDb(db?: Db): Promise<Db> {
    return db ?? (await getDb());
  }

  async insertPost(
    doc: PostDoc,
    options: PostQueryOptions = {}
  ): Promise<WithId<PostDoc>> {
    const { posts } = getCollections(await this.resolveDb(options.db));
    const result = await posts.insertOne(doc, { session: options.session });
    return { ...doc, _id: result.insertedId };
  }

  async findById(
    postId: ObjectId,
    options: PostQueryOptions = {}
  ): Promise<WithId<PostDoc> | null> {
    const { posts } = getCollections(await this.resolveDb(options.db));
    return posts.findOne({ _id: postId }, { session: options.session });
  }

  async listPaginated(
    params: {
      page: number;
      pageSize: number;
      hashtag?: string;
      authorId?: ObjectId;
    },
    options: PostQueryOptions = {}
  ): Promise<{ items: WithId<PostDoc>[]; totalItems: number }> {
    const { posts } = getCollections(await this.resolveDb(options.db));
    const filter: Filter<PostDoc> = {};
    if (params.hashtag) {
      filter.hashtags = params.hashtag;
    }
    if (params.authorId) {
      filter.authorId = params.authorId;
    }

    const skip = (params.page - 1) * params.pageSize;
    const [items, totalItems] = await Promise.all([
      posts
        .find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(params.pageSize)
        .toArray(),
      posts.countDocuments(filter),
    ]);

    return { items, totalItems };
  }

  async incrementInteractionStat(
    postId: ObjectId,
    field: "likesCount" | "sharesCount",
    now: Date,
    options: PostQueryOptions = {}
  ): Promise<WithId<PostDoc> | null> {
    const { posts } = getCollections(await this.resolveDb(options.db));
    return posts.findOneAndUpdate(
      { _id: postId },
      {
        $inc: { [`stats.${field}`]: 1 },
        $set: { updatedAt: now },
      },
      { returnDocument: "after", session: options.session }
    );
  }

  async pushRecentCommentAndIncrement(
    postId: ObjectId,
    embedded: EmbeddedComment,
    now: Date,
    options: PostQueryOptions = {}
  ): Promise<WithId<PostDoc> | null> {
    const { posts } = getCollections(await this.resolveDb(options.db));
    return posts.findOneAndUpdate(
      { _id: postId },
      {
        $inc: { "stats.commentsCount": 1 },
        $set: { updatedAt: now },
        $push: {
          recentComments: {
            $each: [embedded],
            $sort: { createdAt: -1 },
            $slice: RECENT_COMMENTS_LIMIT,
          },
        },
      },
      { returnDocument: "after", session: options.session }
    );
  }
}

export const postsRepository = new PostsRepository();
