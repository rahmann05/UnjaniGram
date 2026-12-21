export const COLLECTIONS = {
  USERS: "users",
  POSTS: "posts",
  COMMENTS: "comments",
  FOLLOWS: "follows",
  NOTIFICATIONS: "notifications",
} as const;

export type CollectionName = (typeof COLLECTIONS)[keyof typeof COLLECTIONS];

export const RECENT_COMMENTS_LIMIT = 3;
export const NOTIFICATION_TTL_DAYS = 30;
export const NOTIFICATION_TTL_SECONDS = NOTIFICATION_TTL_DAYS * 24 * 60 * 60; // 2_592_000

export const BANNED_HASHTAGS = ["spam", "judol"] as const;

export const ENGAGEMENT_WEIGHTS = {
  LIKE: 1,
  COMMENT: 2,
  SHARE: 3,
} as const;

export const CACHE_PREFIX = "unjanigram" as const;

export const CACHE_TTL_SECONDS = {
  HOME_FEED: 30,
  TRENDING_HASHTAGS: 60,
  TOP_CREATORS: 120,
} as const;
