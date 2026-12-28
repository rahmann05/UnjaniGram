import { z } from "zod";
import {
  httpUrlSchema,
  normalizeHashtag,
  objectIdStringSchema,
  paginationQuerySchema,
} from "./common.schema";

export const geoCoordinatesSchema = z.tuple([
  z
    .number()
    .min(-180, "Longitude harus di antara -180 sampai 180")
    .max(180, "Longitude harus di antara -180 sampai 180"),
  z
    .number()
    .min(-90, "Latitude harus di antara -90 sampai 90")
    .max(90, "Latitude harus di antara -90 sampai 90"),
]);

export const postLocationInputSchema = z.object({
  type: z.literal("Point").default("Point"),
  coordinates: geoCoordinatesSchema,
  placeName: z.string().trim().min(2).max(120),
});

export type PostLocationInput = z.infer<typeof postLocationInputSchema>;

export const createPostBodySchema = z.object({
  authorId: objectIdStringSchema,
  content: z
    .string()
    .trim()
    .min(1, "Konten unggahan tidak boleh kosong")
    .max(1000, "Konten unggahan maksimal 1000 karakter"),
  mediaUrls: z.array(httpUrlSchema).max(4).default([]),
  extraHashtags: z.array(z.string().trim()).max(20).optional(),
  hashtags: z.array(z.string().trim()).max(20).optional(),
  location: postLocationInputSchema.optional(),
});

export type CreatePostBody = z.infer<typeof createPostBodySchema>;

export const listPostsQuerySchema = paginationQuerySchema.extend({
  hashtag: z
    .string()
    .trim()
    .optional()
    .transform((value) => (value ? normalizeHashtag(value) : undefined)),
  authorId: objectIdStringSchema.optional(),
});

export type ListPostsQuery = z.infer<typeof listPostsQuerySchema>;

export const postInteractionBodySchema = z.object({
  actorId: objectIdStringSchema,
});

export type PostInteractionBody = z.infer<typeof postInteractionBodySchema>;
