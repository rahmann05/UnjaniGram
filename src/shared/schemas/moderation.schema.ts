import { z } from "zod";
import { BANNED_HASHTAGS } from "@/shared/constants/domain.constants";
import { HASHTAG_ITEM_REGEX } from "@/shared/utils/hashtags";
import { normalizeHashtag } from "./common.schema";

export const purgeSpamQuerySchema = z.object({
  tags: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((value, ctx) => {
      if (value === undefined) {
        return [...BANNED_HASHTAGS];
      }

      const rawItems = Array.isArray(value) ? value : value.split(",");
      const normalized = Array.from(
        new Set(
          rawItems
            .map((item) => normalizeHashtag(item))
            .filter((item) => HASHTAG_ITEM_REGEX.test(item))
        )
      );

      if (normalized.length === 0) {
        ctx.addIssue({
          code: "custom",
          message:
            "Parameter tags tidak mengandung tagar valid (huruf kecil, angka, atau underscore).",
        });
        return z.NEVER;
      }

      return normalized;
    }),
});

export type PurgeSpamQuery = z.infer<typeof purgeSpamQuerySchema>;
