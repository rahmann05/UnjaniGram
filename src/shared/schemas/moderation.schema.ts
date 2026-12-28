import { z } from "zod";
import { BANNED_HASHTAGS } from "@/shared/constants/domain.constants";
import { HASHTAG_ITEM_REGEX, normalizeHashtag } from "./common.schema";

const MAX_PURGE_TAGS_RAW_LENGTH = 500;
const MAX_PURGE_TAGS_COUNT = 20;

export const purgeSpamQuerySchema = z.object({
  tags: z
    .union([
      z.string().max(MAX_PURGE_TAGS_RAW_LENGTH, "Parameter tags terlalu panjang"),
      z.array(z.string().max(60)).max(MAX_PURGE_TAGS_COUNT),
    ])
    .optional()
    .transform((value, ctx) => {
      if (value === undefined) {
        return [...BANNED_HASHTAGS];
      }

      const rawItems = (Array.isArray(value) ? value : value.split(","))
        .map((item) => item.trim())
        .filter((item) => item.length > 0);

      if (rawItems.length === 0 || rawItems.length > MAX_PURGE_TAGS_COUNT) {
        ctx.addIssue({
          code: "custom",
          message: `Parameter tags harus berisi 1-${MAX_PURGE_TAGS_COUNT} tagar valid.`,
        });
        return z.NEVER;
      }

      const normalized = new Set<string>();
      for (const raw of rawItems) {
        const tag = normalizeHashtag(raw);
        if (!HASHTAG_ITEM_REGEX.test(tag)) {
          ctx.addIssue({
            code: "custom",
            message: `Tagar "${raw}" tidak valid (gunakan huruf kecil, angka, atau underscore).`,
          });
          return z.NEVER;
        }
        normalized.add(tag);
      }

      return Array.from(normalized);
    }),
});

export type PurgeSpamQuery = z.infer<typeof purgeSpamQuerySchema>;

export function extractTagsFromSearchParams(
  searchParams: URLSearchParams
): string[] | undefined {
  const values = searchParams.getAll("tags").filter((v) => v !== "");
  if (values.length === 0) return undefined;
  return values;
}
