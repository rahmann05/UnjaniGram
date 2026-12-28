import type {
  CreatorLeaderboardDto,
  PopularPostDto,
  TopPostVolumeAuthorDto,
  TrendingHashtagDto,
} from "@/shared/types/dtos";
import { toPostDto } from "../users/users.mapper";
import type {
  RawPopularPostRow,
  RawTopCreatorRow,
  RawTopVolumeAuthorRow,
  RawTrendingRow,
} from "./analytics.repository";

export function toTrendingHashtagDto(row: RawTrendingRow): TrendingHashtagDto {
  return {
    hashtag: row.hashtag,
    count: row.count,
    totalLikes: row.totalLikes,
    totalComments: row.totalComments,
    latestUsedAt: row.latestUsedAt.toISOString(),
  };
}

export function toCreatorLeaderboardDto(
  row: RawTopCreatorRow
): CreatorLeaderboardDto {
  return {
    authorId: row.authorId.toHexString(),
    creator: {
      id: row.creator._id.toHexString(),
      username: row.creator.username,
      fullName: row.creator.fullName,
      avatarUrl: row.creator.avatarUrl ?? undefined,
      faculty: row.creator.faculty ?? undefined,
      isVerified: row.creator.isVerified,
      stats: { ...row.creator.stats },
    },
    totalPosts: row.totalPosts,
    totalLikes: row.totalLikes,
    totalComments: row.totalComments,
    totalShares: row.totalShares,
    engagementScore: row.engagementScore,
  };
}

export function toPopularPostDto(row: RawPopularPostRow): PopularPostDto {
  return {
    ...toPostDto(row),
    totalEngagement: row.totalEngagement,
  };
}

export function toTopVolumeAuthorDto(
  row: RawTopVolumeAuthorRow
): TopPostVolumeAuthorDto {
  return {
    authorId: row.authorId.toHexString(),
    username: row.username,
    fullName: row.fullName,
    avatarUrl: row.avatarUrl ?? undefined,
    faculty: row.faculty ?? undefined,
    isVerified: row.isVerified,
    postsCount: row.postsCount,
    totalInteractions: row.totalInteractions,
    latestPostAt: row.latestPostAt.toISOString(),
  };
}
