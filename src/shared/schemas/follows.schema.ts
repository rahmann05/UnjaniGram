import { z } from "zod";
import { objectIdStringSchema } from "./common.schema";

const followPairSchema = z.object({
  followerId: objectIdStringSchema,
  followingId: objectIdStringSchema,
});

export const followActionBodySchema = followPairSchema
  .extend({
    simulateFailure: z.boolean().default(false),
  })
  .refine((data) => data.followerId !== data.followingId, {
    message: "Anda tidak dapat mengikuti akun sendiri.",
    path: ["followingId"],
  });

export type FollowActionBody = z.infer<typeof followActionBodySchema>;

export const unfollowActionBodySchema = followPairSchema.refine(
  (data) => data.followerId !== data.followingId,
  {
    message: "Anda tidak dapat berhenti mengikuti akun sendiri.",
    path: ["followingId"],
  }
);

export type UnfollowActionBody = z.infer<typeof unfollowActionBodySchema>;
