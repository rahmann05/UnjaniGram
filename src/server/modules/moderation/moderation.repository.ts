import { ObjectId, type ClientSession, type Db, type WithId } from "mongodb";
import { getDb } from "@/server/db/client";
import { getCollections } from "@/server/db/collections";
import type { PostDoc } from "@/server/db/models";

export interface ModerationQueryOptions {
  session?: ClientSession;
  db?: Db;
}

export class ModerationRepository {
  private async resolveDb(db?: Db): Promise<Db> {
    return db ?? (await getDb());
  }

  async findPostsByTags(
    tags: string[],
    options: ModerationQueryOptions = {}
  ): Promise<WithId<Pick<PostDoc, "_id" | "authorId" | "author" | "content" | "hashtags" | "createdAt">>[]> {
    const { posts } = getCollections(await this.resolveDb(options.db));
    return posts
      .find(
        { hashtags: { $in: tags } },
        {
          projection: {
            _id: 1,
            authorId: 1,
            author: 1,
            content: 1,
            hashtags: 1,
            createdAt: 1,
          },
          session: options.session,
        }
      )
      .sort({ createdAt: -1 })
      .toArray();
  }

  async countCommentsForPosts(
    postIds: ObjectId[],
    options: ModerationQueryOptions = {}
  ): Promise<number> {
    if (postIds.length === 0) return 0;
    const { comments } = getCollections(await this.resolveDb(options.db));
    return comments.countDocuments(
      { postId: { $in: postIds } },
      { session: options.session }
    );
  }

  async deleteCommentsForPosts(
    postIds: ObjectId[],
    options: ModerationQueryOptions = {}
  ): Promise<number> {
    if (postIds.length === 0) return 0;
    const { comments } = getCollections(await this.resolveDb(options.db));
    const result = await comments.deleteMany(
      { postId: { $in: postIds } },
      { session: options.session }
    );
    return result.deletedCount;
  }

  async deletePostsByIds(
    postIds: ObjectId[],
    options: ModerationQueryOptions = {}
  ): Promise<number> {
    if (postIds.length === 0) return 0;
    const { posts } = getCollections(await this.resolveDb(options.db));
    const result = await posts.deleteMany(
      { _id: { $in: postIds } },
      { session: options.session }
    );
    return result.deletedCount;
  }

  async decrementAuthorsPostCounts(
    decrementByAuthor: Map<string, number>,
    now: Date,
    options: ModerationQueryOptions = {}
  ): Promise<number> {
    if (decrementByAuthor.size === 0) return 0;
    const { users } = getCollections(await this.resolveDb(options.db));

    await users.bulkWrite(
      Array.from(decrementByAuthor.entries()).map(([authorHex, count]) => ({
        updateOne: {
          filter: { _id: new ObjectId(authorHex) },
          update: [
            {
              $set: {
                "stats.postsCount": {
                  $max: [0, { $subtract: ["$stats.postsCount", count] }],
                },
                updatedAt: now,
              },
            },
          ],
        },
      })),
      { session: options.session }
    );

    return decrementByAuthor.size;
  }
}

export const moderationRepository = new ModerationRepository();
