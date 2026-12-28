import type { Db } from "mongodb";
import { cacheService } from "@/server/cache/cache.service";
import { parseObjectId } from "@/server/db/object-id";
import { withMongoTransaction } from "@/server/db/transaction";
import { NotFoundError } from "@/server/http/errors";
import { CACHE_PREFIX } from "@/shared/constants/domain.constants";
import {
  createCommentBodySchema,
  type CreateCommentBody,
} from "@/shared/schemas/comments.schema";
import type { PaginationMeta } from "@/shared/types/api.types";
import type { CommentCreatedResultDto, CommentDto } from "@/shared/types/dtos";
import { notificationsRepository } from "../notifications/notifications.repository";
import { toEmbeddedCommentDto } from "../posts/posts.mapper";
import { postsRepository } from "../posts/posts.repository";
import { toAuthorSnapshot } from "../users/users.mapper";
import { usersRepository } from "../users/users.repository";
import { toCommentDto } from "./comments.mapper";
import { commentsRepository } from "./comments.repository";

export class CommentsService {
  constructor(private readonly targetDb?: Db) {}

  async addComment(
    postIdHex: string,
    input: CreateCommentBody
  ): Promise<CommentCreatedResultDto> {
    const postId = parseObjectId(postIdHex);
    const parsed = createCommentBodySchema.parse(input);
    const authorId = parseObjectId(parsed.authorId);

    const { comment, updatedPost } = await withMongoTransaction(
      async ({ db, session }) => {
        const post = await postsRepository.findById(postId, { db, session });
        if (!post) {
          throw new NotFoundError("POST_NOT_FOUND", "Unggahan tidak ditemukan.");
        }

        const author = await usersRepository.findById(authorId, { db, session });
        if (!author) {
          throw new NotFoundError("USER_NOT_FOUND", "Akun pengguna tidak ditemukan.");
        }

        // Guarantee monotonic timestamps so rapid consecutive comments sort deterministically.
        const latestRecentMs = post.recentComments.reduce(
          (max, item) => Math.max(max, item.createdAt.getTime()),
          0
        );
        const now = new Date(Math.max(Date.now(), latestRecentMs + 1));
        const authorSnapshot = toAuthorSnapshot(author);

        const insertedComment = await commentsRepository.insertComment(
          {
            postId,
            authorId,
            author: authorSnapshot,
            content: parsed.content,
            likesCount: 0,
            createdAt: now,
          },
          { db, session }
        );

        const updated = await postsRepository.pushRecentCommentAndIncrement(
          postId,
          {
            commentId: insertedComment._id,
            author: authorSnapshot,
            content: insertedComment.content,
            createdAt: insertedComment.createdAt,
          },
          now,
          { db, session }
        );

        if (!updated) {
          throw new NotFoundError("POST_NOT_FOUND", "Unggahan tidak ditemukan.");
        }

        if (!post.authorId.equals(authorId)) {
          await notificationsRepository.insertNotification(
            {
              recipientId: post.authorId,
              actorId: authorId,
              actor: authorSnapshot,
              type: "COMMENT",
              entityId: post._id,
              message: `@${author.username} mengomentari unggahan Anda.`,
              isRead: false,
              createdAt: now,
            },
            { db, session }
          );
        }

        return { comment: insertedComment, updatedPost: updated };
      },
      this.targetDb
    );

    if (!this.targetDb) {
      await cacheService.delByPrefix(`${CACHE_PREFIX}:`);
    }

    return {
      comment: toCommentDto(comment),
      postId: updatedPost._id.toHexString(),
      commentsCount: updatedPost.stats.commentsCount,
      recentComments: updatedPost.recentComments.map(toEmbeddedCommentDto),
    };
  }

  async listCommentsByPost(
    postIdHex: string,
    query: { page?: number; pageSize?: number } = {},
    options: { skipPostCheck?: boolean } = {}
  ): Promise<{ items: CommentDto[]; meta: PaginationMeta }> {
    const postId = parseObjectId(postIdHex);
    if (!options.skipPostCheck) {
      const exists = await postsRepository.findById(postId, {
        db: this.targetDb,
      });
      if (!exists) {
        throw new NotFoundError("POST_NOT_FOUND", "Unggahan tidak ditemukan.");
      }
    }

    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const { items, totalItems } = await commentsRepository.listByPostPaginated(
      { postId, page, pageSize },
      { db: this.targetDb }
    );

    return {
      items: items.map(toCommentDto),
      meta: {
        page,
        pageSize,
        totalItems,
        totalPages: Math.max(1, Math.ceil(totalItems / pageSize)),
      },
    };
  }
}

export const commentsService = new CommentsService();
