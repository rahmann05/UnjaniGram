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

  async getTrendingHashtags(
    hours = 24,
    limit = 5,
    options: { bypassCache?: boolean } = {}
  ): Promise<AnalyticsReadResult<TrendingHashtagDto[]>> {
    const startedAt = performance.now();
    const fetcher = async () => {
      const since = new Date(Date.now() - hours * 60 * 60 * 1000);
      const rows = await analyticsRepository.aggregateTrendingHashtags(
        { since, limit },
        { db: this.targetDb }
      );
      return rows.map(toTrendingHashtagDto);
    };

    if (this.targetDb || options.bypassCache) {
      return {
        data: await fetcher(),
        cacheHit: false,
        executionMs: Math.round(performance.now() - startedAt),
      };
    }

    const result = await cacheService.remember(
      CACHE_KEYS.trending(hours, limit),
      CACHE_TTL_SECONDS.TRENDING_HASHTAGS,
      fetcher
    );
    return {
      data: result.data,
      cacheHit: result.cacheHit,
      executionMs: Math.round(performance.now() - startedAt),
    };
  }

  async getHomeFeed(
    userId: string,
    limit = 10,
    options: { bypassCache?: boolean } = {}
  ): Promise<
    AnalyticsReadResult<{ items: PostDto[]; followingCount: number }>
  > {
    const followerId = parseObjectId(userId);
    const startedAt = performance.now();

    const fetcher = async () => {
      const result = await analyticsRepository.aggregateHomeFeed(
        { followerId, limit },
        { db: this.targetDb }
      );
      return {
        items: result.items.map(toPostDto),
        followingCount: result.followingCount,
      };
    };

    if (this.targetDb || options.bypassCache) {
      return {
        data: await fetcher(),
        cacheHit: false,
        executionMs: Math.round(performance.now() - startedAt),
      };
    }

    const result = await cacheService.remember(
      CACHE_KEYS.homeFeed(followerId.toHexString(), limit),
      CACHE_TTL_SECONDS.HOME_FEED,
      fetcher
    );
    return {
      data: result.data,
      cacheHit: result.cacheHit,
      executionMs: Math.round(performance.now() - startedAt),
    };
  }

  async getTopCreators(
    limit = 5,
    options: { bypassCache?: boolean } = {}
  ): Promise<AnalyticsReadResult<CreatorLeaderboardDto[]>> {
    const startedAt = performance.now();
    const fetcher = async () => {
      const rows = await analyticsRepository.aggregateTopCreators(
        { limit },
        { db: this.targetDb }
      );
      return rows.map(toCreatorLeaderboardDto);
    };

    if (this.targetDb || options.bypassCache) {
      return {
        data: await fetcher(),
        cacheHit: false,
        executionMs: Math.round(performance.now() - startedAt),
      };
    }

    const result = await cacheService.remember(
      CACHE_KEYS.topCreators(limit),
      CACHE_TTL_SECONDS.TOP_CREATORS,
      fetcher
    );
    return {
      data: result.data,
      cacheHit: result.cacheHit,
      executionMs: Math.round(performance.now() - startedAt),
    };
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
