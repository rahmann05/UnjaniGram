/**
 * JSON-safe Transport DTOs shared across Server and Client layers.
 * Semua ObjectId direpresentasikan sebagai string hex, dan Date sebagai ISO-8601 string.
 * File ini tidak boleh mengimpor modul server (seperti `mongodb`).
 */

export interface UserStatsDto {
  followersCount: number;
  followingCount: number;
  postsCount: number;
}

export interface UserDto {
  id: string;
  username: string;
  fullName: string;
  email: string;
  bio: string;
  avatarUrl?: string;
  faculty?: string;
  isVerified: boolean;
  stats: UserStatsDto;
  createdAt: string;
  updatedAt: string;
}

export interface AuthorSnapshotDto {
  userId: string;
  username: string;
  fullName: string;
  avatarUrl?: string;
  isVerified?: boolean;
}

export interface GeoLocationPointDto {
  type: "Point";
  /** Urutan standar MongoDB GeoJSON: [longitude, latitude] */
  coordinates: [number, number];
  placeName: string;
}

export interface EmbeddedCommentDto {
  commentId: string;
  author: AuthorSnapshotDto;
  content: string;
  createdAt: string;
}

export interface PostStatsDto {
  likesCount: number;
  commentsCount: number;
  sharesCount: number;
}

export interface PostDto {
  id: string;
  authorId: string;
  author: AuthorSnapshotDto;
  content: string;
  mediaUrls: string[];
  hashtags: string[];
  location?: GeoLocationPointDto;
  stats: PostStatsDto;
  /** Bounded subset pattern: maksimal 3 komentar terbaru (urut createdAt desc) */
  recentComments: EmbeddedCommentDto[];
  createdAt: string;
  updatedAt: string;
}

export interface CommentDto {
  id: string;
  postId: string;
  authorId: string;
  author: AuthorSnapshotDto;
  content: string;
  likesCount: number;
  createdAt: string;
}

export interface FollowDto {
  id: string;
  followerId: string;
  followingId: string;
  createdAt: string;
}

export type NotificationType =
  | "FOLLOW"
  | "COMMENT"
  | "LIKE"
  | "SHARE"
  | "SYSTEM";

export interface NotificationDto {
  id: string;
  recipientId: string;
  actorId: string;
  actor: AuthorSnapshotDto;
  type: NotificationType;
  entityId?: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface TrendingHashtagDto {
  hashtag: string;
  count: number;
  totalLikes: number;
  totalComments?: number;
  latestUsedAt?: string;
}

export interface CreatorLeaderboardDto {
  authorId: string;
  creator: Pick<
    UserDto,
    | "id"
    | "username"
    | "fullName"
    | "avatarUrl"
    | "faculty"
    | "isVerified"
    | "stats"
  >;
  totalPosts: number;
  totalLikes: number;
  totalComments: number;
  totalShares: number;
  /** Rumus: (likes * 1) + (comments * 2) + (shares * 3) */
  engagementScore: number;
}

export interface PopularPostDto extends PostDto {
  totalEngagement: number;
}

export interface PostDetailDto {
  post: PostDto;
  comments: CommentDto[];
}

export interface ExplainStatsSummaryDto {
  stage: string;
  indexName: string | null;
  executionTimeMillis: number;
  totalDocsExamined: number;
  totalKeysExamined: number;
  nReturned: number;
  winningPlan?: Record<string, unknown>;
}

export interface ExplainComparisonReportDto {
  queryLabel: string;
  beforeIndex: ExplainStatsSummaryDto;
  afterIndex: ExplainStatsSummaryDto;
  docsReductionPercent: number;
  timeDeltaMs: number;
  ranAt: string;
}

export interface RedisHealthDto {
  enabled: boolean;
  connected: boolean;
  host: string | null;
  port: number | null;
  latencyMs: number;
  ping: string | null;
  error?: string;
}

export interface DatabaseHealthDto {
  connected: boolean;
  version: string | null;
  dbName: string;
  replicaSet: string | null;
  transactionsSupported: boolean;
  existingCollections: string[];
  latencyMs: number;
  error?: string;
  redis: RedisHealthDto;
}

export interface UserWithFollowStateDto extends UserDto {
  isFollowedByViewer: boolean;
}

export interface UserProfileDetailDto {
  user: UserDto;
  isFollowedByViewer: boolean;
  recentPosts: PostDto[];
}

export interface FollowStatsSnapshotDto {
  followerFollowingCount: number;
  targetFollowersCount: number;
}

export interface FollowActionResultDto {
  committed: boolean;
  rolledBack: boolean;
  follow?: FollowDto;
  beforeStats: FollowStatsSnapshotDto;
  afterStats: FollowStatsSnapshotDto;
  followExistsInDb: boolean;
  notificationsCountBefore?: number;
  notificationsCountAfter?: number;
}

export interface UnfollowActionResultDto {
  unfollowed: boolean;
  beforeStats: FollowStatsSnapshotDto;
  afterStats: FollowStatsSnapshotDto;
}

export interface CommentCreatedResultDto {
  comment: CommentDto;
  postId: string;
  commentsCount: number;
  recentComments: EmbeddedCommentDto[];
}

export interface SpamSamplePostDto {
  id: string;
  authorUsername: string;
  content: string;
  hashtags: string[];
  createdAt: string;
}

export interface SpamPreviewReportDto {
  targetTags: string[];
  matchedPostsCount: number;
  linkedCommentsCount: number;
  affectedAuthorsCount: number;
  samplePosts: SpamSamplePostDto[];
}

export interface SpamPurgeReportDto {
  targetTags: string[];
  deletedPostsCount: number;
  deletedCommentsCount: number;
  updatedAuthorsCount: number;
  remainingOrphanComments: number;
  executedAt: string;
}

export interface TopPostVolumeAuthorDto {
  authorId: string;
  username: string;
  fullName: string;
  avatarUrl?: string;
  faculty?: string;
  isVerified: boolean;
  postsCount: number;
  totalInteractions: number;
  latestPostAt: string;
}

export interface SeedSummaryDto {
  preset: "standard" | "stress";
  seedKey: number;
  counts: {
    users: number;
    posts: number;
    comments: number;
    follows: number;
    notifications: number;
  };
  spamPostsCount: number;
  postsLast24hCount: number;
  durationMs: number;
  seededAt: string;
}

export interface CollectionIndexMetadataDto {
  name: string;
  key: Record<string, number | string>;
  unique?: boolean;
  sparse?: boolean;
  expireAfterSeconds?: number;
}

export interface CollectionInspectorDto {
  name: string;
  documentCount: number;
  hasStrictValidator: boolean;
  indexes: CollectionIndexMetadataDto[];
}
