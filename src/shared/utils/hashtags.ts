import { normalizeHashtag } from "@/shared/schemas/common.schema";

export const HASHTAG_ITEM_REGEX = /^[a-z0-9_]{1,50}$/;
export const MAX_HASHTAGS_PER_POST = 20;

const INLINE_HASHTAG_PATTERN = /#([a-zA-Z0-9_]+)/g;
const REGEX_META_CHARS = /[.*+?^${}()|[\]\\]/g;

export function extractNormalizedHashtags(
  content: string,
  extra: string[] = []
): string[] {
  const unique = new Set<string>();

  for (const match of content.matchAll(INLINE_HASHTAG_PATTERN)) {
    const raw = match[1];
    if (!raw) continue;
    const normalized = normalizeHashtag(raw);
    if (HASHTAG_ITEM_REGEX.test(normalized)) {
      unique.add(normalized);
      if (unique.size >= MAX_HASHTAGS_PER_POST) {
        return Array.from(unique);
      }
    }
  }

  for (const tag of extra) {
    const normalized = normalizeHashtag(tag);
    if (HASHTAG_ITEM_REGEX.test(normalized)) {
      unique.add(normalized);
      if (unique.size >= MAX_HASHTAGS_PER_POST) {
        return Array.from(unique);
      }
    }
  }

  return Array.from(unique);
}

export function escapeMongoRegex(input: string): string {
  return input.replace(REGEX_META_CHARS, "\\$&");
}
