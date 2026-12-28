import { z } from "zod";

export const objectIdStringSchema = z
  .string()
  .regex(/^[a-fA-F0-9]{24}$/, "Format ObjectId tidak valid (harus 24 karakter hex)");

export const optionalObjectIdQuerySchema = z
  .string()
  .trim()
  .optional()
  .transform((value, ctx) => {
    if (!value) return undefined;
    if (!/^[a-fA-F0-9]{24}$/.test(value)) {
      ctx.addIssue({
        code: "custom",
        message: "Format ObjectId tidak valid (harus 24 karakter hex)",
      });
      return z.NEVER;
    }
    return value;
  });

export const httpUrlSchema = z
  .string()
  .trim()
  .url("Format URL tidak valid")
  .refine(
    (value) => {
      try {
        const protocol = new URL(value).protocol;
        return protocol === "http:" || protocol === "https:";
      } catch {
        return false;
      }
    },
    { message: "URL harus menggunakan protokol http atau https" }
  );

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(10),
});

export type PaginationQuery = z.infer<typeof paginationQuerySchema>;

export const HASHTAG_ITEM_REGEX = /^[a-z0-9_]{1,50}$/;

export const booleanQueryParamSchema = z
  .union([z.boolean(), z.string()])
  .optional()
  .transform((value, ctx) => {
    if (value === undefined) return false;
    if (typeof value === "boolean") return value;
    const normalized = value.trim().toLowerCase();
    if (normalized === "" || normalized === "false" || normalized === "0") {
      return false;
    }
    if (normalized === "true" || normalized === "1") {
      return true;
    }
    ctx.addIssue({
      code: "custom",
      message: "Nilai boolean tidak valid (gunakan true, false, 1, atau 0).",
    });
    return z.NEVER;
  });

export function normalizeHashtag(tag: string): string {
  return tag.trim().replace(/^#+/, "").toLowerCase();
}

export const hashtagTokenSchema = z
  .string()
  .trim()
  .transform((value) => normalizeHashtag(value))
  .refine(
    (value) => HASHTAG_ITEM_REGEX.test(value),
    "Tagar harus 1-50 karakter huruf kecil, angka, atau underscore"
  );

export const optionalHashtagQuerySchema = z
  .string()
  .trim()
  .optional()
  .transform((value, ctx) => {
    if (!value) return undefined;
    const normalized = normalizeHashtag(value);
    if (!normalized) return undefined;
    if (!HASHTAG_ITEM_REGEX.test(normalized)) {
      ctx.addIssue({
        code: "custom",
        message: "Tagar harus 1-50 karakter huruf kecil, angka, atau underscore",
      });
      return z.NEVER;
    }
    return normalized;
  });
