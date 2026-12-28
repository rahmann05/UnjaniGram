import { z } from "zod";
import {
  booleanQueryParamSchema,
  normalizeHashtag,
  objectIdStringSchema,
} from "./common.schema";

export const trendingQuerySchema = z.object({
  hours: z.coerce.number().int().min(1).max(720).default(24),
  limit: z.coerce.number().int().min(1).max(20).default(5),
  fresh: booleanQueryParamSchema,
});

export type TrendingQuery = z.infer<typeof trendingQuerySchema>;

export const feedQuerySchema = z.object({
  userId: objectIdStringSchema.optional(),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  fresh: booleanQueryParamSchema,
});

export type FeedQuery = z.infer<typeof feedQuerySchema>;

export const topCreatorsQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(20).default(5),
  fresh: booleanQueryParamSchema,
});

export type TopCreatorsQuery = z.infer<typeof topCreatorsQuerySchema>;

export const searchPostsQuerySchema = z.object({
  q: z.string().trim().max(120).optional(),
  hashtag: z
    .string()
    .trim()
    .optional()
    .transform((value) => (value ? normalizeHashtag(value) : undefined)),
  mode: z.enum(["posts", "authors"]).default("posts"),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export type SearchPostsQuery = z.infer<typeof searchPostsQuerySchema>;

export const seedLabBodySchema = z.object({
  preset: z.enum(["standard", "stress"]).default("standard"),
});

export type SeedLabBody = z.infer<typeof seedLabBodySchema>;

export const benchmarkExplainBodySchema = z.object({
  userId: objectIdStringSchema.optional(),
});

export type BenchmarkExplainBody = z.infer<typeof benchmarkExplainBodySchema>;
