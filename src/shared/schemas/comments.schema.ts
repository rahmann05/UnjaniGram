import { z } from "zod";
import { objectIdStringSchema, paginationQuerySchema } from "./common.schema";

export const createCommentBodySchema = z.object({
  authorId: objectIdStringSchema,
  content: z
    .string()
    .trim()
    .min(1, "Komentar tidak boleh kosong")
    .max(500, "Komentar maksimal 500 karakter"),
});

export type CreateCommentBody = z.infer<typeof createCommentBodySchema>;

export const listCommentsQuerySchema = paginationQuerySchema.extend({
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export type ListCommentsQuery = z.infer<typeof listCommentsQuerySchema>;
