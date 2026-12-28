import { CACHE_PREFIX } from "@/shared/constants/domain.constants";

export const CACHE_KEYS = {
  trending(hours = 24, limit = 5): string {
    return `${CACHE_PREFIX}:trending:${hours}h:${limit}`;
  },
  homeFeed(userId: string, limit = 10): string {
    return `${CACHE_PREFIX}:feed:${userId}:${limit}`;
  },
  topCreators(limit = 5): string {
    return `${CACHE_PREFIX}:creators:top:${limit}`;
  },
} as const;
