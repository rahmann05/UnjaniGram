import type { ClientSession, Db, ObjectId, WithId } from "mongodb";
import { getDb } from "@/server/db/client";
import { getCollections } from "@/server/db/collections";
import type { CommentDoc } from "@/server/db/models";

export interface CommentQueryOptions {
  session?: ClientSession;
  db?: Db;
}

export class CommentsRepository {
  private async resolveDb(db?: Db): Promise<Db> {
    return db ?? (await getDb());
  }

  async insertComment(
    doc: CommentDoc,
    options: CommentQueryOptions = {}
  ): Promise<WithId<CommentDoc>> {
    const { comments } = getCollections(await this.resolveDb(options.db));
    const result = await comments.insertOne(doc, { session: options.session });
    return { ...doc, _id: result.insertedId };
  }

  async listByPostPaginated(
    params: { postId: ObjectId; page: number; pageSize: number },
    options: CommentQueryOptions = {}
  ): Promise<{ items: WithId<CommentDoc>[]; totalItems: number }> {
    const { comments } = getCollections(await this.resolveDb(options.db));
    const filter = { postId: params.postId };
    const skip = (params.page - 1) * params.pageSize;

    const [items, totalItems] = await Promise.all([
      comments
        .find(filter)
        .sort({ createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(params.pageSize)
        .toArray(),
      comments.countDocuments(filter),
    ]);

    return { items, totalItems };
  }
}

export const commentsRepository = new CommentsRepository();
