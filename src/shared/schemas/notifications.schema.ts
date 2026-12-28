import { z } from "zod";
import {
  booleanQueryParamSchema,
  objectIdStringSchema,
  optionalObjectIdQuerySchema,
  paginationQuerySchema,
} from "./common.schema";

export const notificationTypeSchema = z.enum([
  "FOLLOW",
  "COMMENT",
  "LIKE",
  "SHARE",
  "SYSTEM",
]);

export const listNotificationsQuerySchema = paginationQuerySchema.extend({
  recipientId: optionalObjectIdQuerySchema,
  unreadOnly: booleanQueryParamSchema,
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});

export type ListNotificationsQuery = z.infer<
  typeof listNotificationsQuerySchema
>;

export const markAllNotificationsReadBodySchema = z.object({
  recipientId: objectIdStringSchema,
});

export type MarkAllNotificationsReadBody = z.infer<
  typeof markAllNotificationsReadBodySchema
>;
