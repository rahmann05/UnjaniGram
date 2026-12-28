import { z } from "zod";
import {
  httpUrlSchema,
  objectIdStringSchema,
  optionalObjectIdQuerySchema,
  paginationQuerySchema,
} from "./common.schema";

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(
    /^[a-z0-9_]{3,30}$/,
    "Username harus 3-30 karakter huruf kecil, angka, atau underscore"
  );

export const createUserBodySchema = z.object({
  username: usernameSchema,
  fullName: z.string().trim().min(2).max(80),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(254, "Email maksimal 254 karakter")
    .regex(/^[^@\s]+@[^@\s]+\.[^@\s]+$/, "Format email tidak valid"),
  bio: z.string().trim().max(240).default(""),
  avatarUrl: httpUrlSchema.optional(),
  faculty: z.string().trim().max(80).optional(),
  isVerified: z.boolean().default(false),
});

export type CreateUserBody = z.infer<typeof createUserBodySchema>;

export const listUsersQuerySchema = paginationQuerySchema.extend({
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
  search: z.string().trim().max(100).optional(),
  viewerId: optionalObjectIdQuerySchema,
});

export type ListUsersQuery = z.infer<typeof listUsersQuerySchema>;

export const setActivePersonaBodySchema = z.object({
  userId: objectIdStringSchema,
});

export type SetActivePersonaBody = z.infer<typeof setActivePersonaBodySchema>;
