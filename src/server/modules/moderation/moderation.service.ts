import type { Db } from "mongodb";
import { CACHE_KEYS } from "@/server/cache/cache-keys";
import { cacheService } from "@/server/cache/cache.service";
import { withMongoTransaction } from "@/server/db/transaction";
import { purgeSpamQuerySchema } from "@/shared/schemas/moderation.schema";
import type {
  SpamPreviewReportDto,
  SpamPurgeReportDto,
} from "@/shared/types/dtos";
import { moderationRepository } from "./moderation.repository";

export class ModerationService {
  constructor(private readonly targetDb?: Db) {}

  private resolveTargetTags(rawTags?: string | string[]): string[] {
    return purgeSpamQuerySchema.parse({ tags: rawTags }).tags;
  }

  async previewBannedPosts(
    rawTags?: string | string[]
  ): Promise<SpamPreviewReportDto> {
    const targetTags = this.resolveTargetTags(rawTags);
    const matchingPosts = await moderationRepository.findPostsByTags(
      targetTags,
      { db: this.targetDb }
    );
    const postIds = matchingPosts.map((post) => post._id);
    const linkedCommentsCount = await moderationRepository.countCommentsForPosts(
      postIds,
      { db: this.targetDb }
    );
    const uniqueAuthors = new Set(
      matchingPosts.map((post) => post.authorId.toHexString())
    );

    return {
      targetTags,
      matchedPostsCount: matchingPosts.length,
      linkedCommentsCount,
      affectedAuthorsCount: uniqueAuthors.size,
      samplePosts: matchingPosts.slice(0, 5).map((post) => ({
        id: post._id.toHexString(),
        authorUsername: post.author.username,
        content: post.content,
        hashtags: [...post.hashtags],
        createdAt: post.createdAt.toISOString(),
      })),
    };
  }

  async purgeBannedPosts(
    rawTags?: string | string[]
  ): Promise<SpamPurgeReportDto> {
    const targetTags = this.resolveTargetTags(rawTags);

    const report = await withMongoTransaction(async ({ db, session }) => {
      const now = new Date();
      const matchingPosts = await moderationRepository.findPostsByTags(
        targetTags,
        { db, session }
      );

      if (matchingPosts.length === 0) {
        return {
          targetTags,
          deletedPostsCount: 0,
          deletedCommentsCount: 0,
          updatedAuthorsCount: 0,
          remainingOrphanComments: 0,
          executedAt: now.toISOString(),
        };
      }

      const spamPostIds = matchingPosts.map((post) => post._id);
      const decrementByAuthor = new Map<string, number>();
      for (const post of matchingPosts) {
        const key = post.authorId.toHexString();
        decrementByAuthor.set(key, (decrementByAuthor.get(key) ?? 0) + 1);
      }

      const deletedCommentsCount =
        await moderationRepository.deleteCommentsForPosts(spamPostIds, {
          db,
          session,
        });
      const deletedPostsCount = await moderationRepository.deletePostsByIds(
        spamPostIds,
        { db, session }
      );
      const updatedAuthorsCount =
        await moderationRepository.decrementAuthorsPostCounts(
          decrementByAuthor,
          now,
          { db, session }
        );
      const remainingOrphanComments =
        await moderationRepository.countCommentsForPosts(spamPostIds, {
          db,
          session,
        });

      return {
        targetTags,
        deletedPostsCount,
        deletedCommentsCount,
        updatedAuthorsCount,
        remainingOrphanComments,
        executedAt: now.toISOString(),
      };
    }, this.targetDb);

    if (!this.targetDb && report.deletedPostsCount > 0) {
      await cacheService.del([
        CACHE_KEYS.trending(24, 5),
        CACHE_KEYS.topCreators(5),
      ]);
    }

    return report;
  }
}

export const moderationService = new ModerationService();
