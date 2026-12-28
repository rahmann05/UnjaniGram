import type { Db } from "mongodb";
import { CACHE_KEYS } from "@/server/cache/cache-keys";
import { cacheService } from "@/server/cache/cache.service";
import { parseObjectId } from "@/server/db/object-id";
import { CACHE_TTL_SECONDS } from "@/shared/constants/domain.constants";
import {
  searchPostsQuerySchema,
  type SearchPostsQuery,
} from "@/shared/schemas/analytics.schema";
import type {
  CreatorLeaderboardDto,
  PopularPostDto,
  PostDto,
  TopPostVolumeAuthorDto,
  TrendingHashtagDto,
} from "@/shared/types/dtos";
import { toPostDto } from "../users/users.mapper";
import {
  toCreatorLeaderboardDto,
  toPopularPostDto,
  toTopVolumeAuthorDto,
  toTrendingHashtagDto,
} from "./analytics.mapper";
import { analyticsRepository } from "./analytics.repository";

export interface AnalyticsReadResult<T> {
  data: T;
  cacheHit: boolean;
  executionMs: number;
}

export class AnalyticsService {
  constructor(private readonly targetDb?: Db) {}

  private async readCached<T>(
    key: string,
    ttlSeconds: number,
    fetcher: () => Promise<T>,
    bypassCache?: boolean
  ): Promise<AnalyticsReadResult<T>> {
    const startedAt = performance.now();

    if (this.targetDb) {
      return {
        data: await fetcher(),
        cacheHit: false,
        executionMs: Math.round(performance.now() - startedAt),
      };
    }

    if (bypassCache) {
      const fresh = await fetcher();
      await cacheService.setJson(key, fresh, ttlSeconds);
      return {
        data: fresh,
        cacheHit: false,
        executionMs: Math.round(performance.now() - startedAt),
      };
    }

    const result = await cacheService.remember(key, ttlSeconds, fetcher);
    return {
      data: result.data,
      cacheHit: result.cacheHit,
      executionMs: Math.round(performance.now() - startedAt),
    };
  }

  async getTrendingHashtags(
    hours = 24,
    limit = 5,
    options: { bypassCache?: boolean } = {}
  ): Promise<AnalyticsReadResult<TrendingHashtagDto[]>> {
    return this.readCached(
      CACHE_KEYS.trending(hours, limit),
      CACHE_TTL_SECONDS.TRENDING_HASHTAGS,
      async () => {
        const since = new Date(Date.now() - hours * 60 * 60 * 1000);
        const rows = await analyticsRepository.aggregateTrendingHashtags(
          { since, limit },
          { db: this.targetDb }
        );
        return rows.map(toTrendingHashtagDto);
      },
      options.bypassCache
    );
  }

  async getHomeFeed(
    userId: string,
    limit = 10,
    options: { bypassCache?: boolean } = {}
  ): Promise<
    AnalyticsReadResult<{ items: PostDto[]; followingCount: number }>
  > {
    const followerId = parseObjectId(userId);
    return this.readCached(
      CACHE_KEYS.homeFeed(followerId.toHexString(), limit),
      CACHE_TTL_SECONDS.HOME_FEED,
      async () => {
        const result = await analyticsRepository.aggregateHomeFeed(
          { followerId, limit },
          { db: this.targetDb }
        );
        return {
          items: result.items.map(toPostDto),
          followingCount: result.followingCount,
        };
      },
      options.bypassCache
    );
  }

  async getTopCreators(
    limit = 5,
    options: { bypassCache?: boolean } = {}
  ): Promise<AnalyticsReadResult<CreatorLeaderboardDto[]>> {
    return this.readCached(
      CACHE_KEYS.topCreators(limit),
      CACHE_TTL_SECONDS.TOP_CREATORS,
      async () => {
        const rows = await analyticsRepository.aggregateTopCreators(
          { limit },
          { db: this.targetDb }
        );
        return rows.map(toCreatorLeaderboardDto);
      },
      options.bypassCache
    );
  }

  async searchMostPopular(
    rawQuery: Partial<SearchPostsQuery>
  ): Promise<{
    data: PopularPostDto[] | TopPostVolumeAuthorDto[];
    mode: "posts" | "authors";
    query: string;
    hashtag: string | null;
    executionMs: number;
  }> {
    const startedAt = performance.now();
    const parsed = searchPostsQuerySchema.parse(rawQuery);

    if (parsed.mode === "authors") {
      const rows = await analyticsRepository.aggregateTopVolumeAuthors(
        { q: parsed.q, hashtag: parsed.hashtag, limit: parsed.limit },
        { db: this.targetDb }
      );
      return {
        data: rows.map(toTopVolumeAuthorDto),
        mode: "authors",
        query: parsed.q ?? "",
        hashtag: parsed.hashtag ?? null,
        executionMs: Math.round(performance.now() - startedAt),
      };
    }

    const rows = await analyticsRepository.aggregatePopularPosts(
      { q: parsed.q, hashtag: parsed.hashtag, limit: parsed.limit },
      { db: this.targetDb }
    );
    return {
      data: rows.map(toPopularPostDto),
      mode: "posts",
      query: parsed.q ?? "",
      hashtag: parsed.hashtag ?? null,
      executionMs: Math.round(performance.now() - startedAt),
    };
  }
}

export const analyticsService = new AnalyticsService();
