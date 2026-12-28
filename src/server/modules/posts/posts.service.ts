import type { Db } from "mongodb";
import { CACHE_KEYS } from "@/server/cache/cache-keys";
import { cacheService } from "@/server/cache/cache.service";
import { parseObjectId } from "@/server/db/object-id";
import { withMongoTransaction } from "@/server/db/transaction";
import { NotFoundError } from "@/server/http/errors";
import {
  createPostBodySchema,
  type CreatePostBody,
  type ListPostsQuery,
} from "@/shared/schemas/posts.schema";
import type { PaginationMeta } from "@/shared/types/api.types";
import type { PostDto, PostStatsDto } from "@/shared/types/dtos";
import { extractNormalizedHashtags } from "@/shared/utils/hashtags";
import { notificationsRepository } from "../notifications/notifications.repository";
import { toAuthorSnapshot } from "../users/users.mapper";
import { usersRepository } from "../users/users.repository";
import { toPostDto } from "./posts.mapper";
import { postsRepository } from "./posts.repository";

export class PostsService {
  constructor(private readonly targetDb?: Db) {}

  async createPost(
    input: Omit<CreatePostBody, "mediaUrls"> & { mediaUrls?: string[] }
  ): Promise<PostDto> {
    const parsed = createPostBodySchema.parse(input);
    const authorId = parseObjectId(parsed.authorId);
    const extraTags = [
      ...(parsed.extraHashtags ?? []),
      ...(parsed.hashtags ?? []),
    ];
    const hashtags = extractNormalizedHashtags(parsed.content, extraTags);

    const created = await withMongoTransaction(async ({ db, session }) => {
      const now = new Date();
      const author = await usersRepository.findById(authorId, { db, session });
      if (!author) {
        throw new NotFoundError("USER_NOT_FOUND", "Penulis tidak ditemukan.");
      }

      const post = await postsRepository.insertPost(
        {
          authorId,
          author: toAuthorSnapshot(author),
          content: parsed.content,
          mediaUrls: parsed.mediaUrls,
          hashtags,
          location: parsed.location
            ? {
                type: "Point",
                coordinates: [
                  parsed.location.coordinates[0],
                  parsed.location.coordinates[1],
                ],
                placeName: parsed.location.placeName,
              }
            : undefined,
          stats: { likesCount: 0, commentsCount: 0, sharesCount: 0 },
          recentComments: [],
          createdAt: now,
          updatedAt: now,
        },
        { db, session }
      );

      await usersRepository.adjustPostsCount(authorId, 1, now, { db, session });
      return post;
    }, this.targetDb);

    if (!this.targetDb) {
      await cacheService.del([
        CACHE_KEYS.trending(24, 5),
        CACHE_KEYS.topCreators(5),
      ]);
    }

    return toPostDto(created);
  }

  async listPosts(
    query: ListPostsQuery
  ): Promise<{ items: PostDto[]; meta: PaginationMeta }> {
    const authorId = query.authorId ? parseObjectId(query.authorId) : undefined;
    const { items, totalItems } = await postsRepository.listPaginated(
      {
        page: query.page,
        pageSize: query.pageSize,
        hashtag: query.hashtag,
        authorId,
      },
      { db: this.targetDb }
    );

    return {
      items: items.map(toPostDto),
      meta: {
        page: query.page,
        pageSize: query.pageSize,
        totalItems,
        totalPages: Math.max(1, Math.ceil(totalItems / query.pageSize)),
      },
    };
  }

  async getPostById(id: string): Promise<PostDto> {
    const postId = parseObjectId(id);
    const post = await postsRepository.findById(postId, { db: this.targetDb });
    if (!post) {
      throw new NotFoundError("POST_NOT_FOUND", "Unggahan tidak ditemukan.");
    }
    return toPostDto(post);
  }

  private async interactPost(
    postIdHex: string,
    actorIdHex: string,
    field: "likesCount" | "sharesCount",
    notifType: "LIKE" | "SHARE",
    verb: string
  ): Promise<{ postId: string; stats: PostStatsDto }> {
    const postId = parseObjectId(postIdHex);
    const actorId = parseObjectId(actorIdHex);

    const updated = await withMongoTransaction(async ({ db, session }) => {
      const now = new Date();
      const actor = await usersRepository.findById(actorId, { db, session });
      if (!actor) {
        throw new NotFoundError("USER_NOT_FOUND", "Akun pengguna tidak ditemukan.");
      }

      const post = await postsRepository.incrementInteractionStat(
        postId,
        field,
        now,
        { db, session }
      );
      if (!post) {
        throw new NotFoundError("POST_NOT_FOUND", "Unggahan tidak ditemukan.");
      }

      if (!post.authorId.equals(actorId)) {
        await notificationsRepository.insertNotification(
          {
            recipientId: post.authorId,
            actorId,
            actor: toAuthorSnapshot(actor),
            type: notifType,
            entityId: post._id,
            message: `@${actor.username} ${verb} unggahan Anda.`,
            isRead: false,
            createdAt: now,
          },
          { db, session }
        );
      }

      return post;
    }, this.targetDb);

    if (!this.targetDb) {
      await cacheService.del(CACHE_KEYS.topCreators(5));
    }

    return {
      postId: updated._id.toHexString(),
      stats: { ...updated.stats },
    };
  }

  async likePost(
    postId: string,
    actorId: string
  ): Promise<{ postId: string; stats: PostStatsDto }> {
    return this.interactPost(postId, actorId, "likesCount", "LIKE", "menyukai");
  }

  async sharePost(
    postId: string,
    actorId: string
  ): Promise<{ postId: string; stats: PostStatsDto }> {
    return this.interactPost(
      postId,
      actorId,
      "sharesCount",
      "SHARE",
      "membagikan"
    );
  }
}

export const postsService = new PostsService();
