import { z } from "zod";
import { objectIdStringSchema } from "./common.schema";

export const followPairBaseSchema = z.object({
  followerId: objectIdStringSchema,
  followingId: objectIdStringSchema,
});

export const followActionInputSchema = followPairBaseSchema.extend({
  simulateFailure: z.boolean().default(false),
});

export const followActionBodySchema = followActionInputSchema.refine(
  (data) => data.followerId.toLowerCase() !== data.followingId.toLowerCase(),
  {
    message: "Anda tidak dapat mengikuti akun sendiri.",
    path: ["followingId"],
  }
);

export type FollowActionBody = z.infer<typeof followActionBodySchema>;

export const unfollowActionBodySchema = followPairBaseSchema.refine(
  (data) => data.followerId.toLowerCase() !== data.followingId.toLowerCase(),
  {
    message: "Anda tidak dapat berhenti mengikuti akun sendiri.",
    path: ["followingId"],
  }
);

export type UnfollowActionBody = z.infer<typeof unfollowActionBodySchema>;
