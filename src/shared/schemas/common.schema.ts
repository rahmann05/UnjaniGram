import { z } from "zod";

export const objectIdStringSchema = z
  .string()
  .regex(/^[a-fA-F0-9]{24}$/, "Format ObjectId tidak valid (harus 24 karakter hex)");

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(10),
});

export type PaginationQuery = z.infer<typeof paginationQuerySchema>;

export function normalizeHashtag(tag: string): string {
  return tag.trim().replace(/^#+/, "").toLowerCase();
}
