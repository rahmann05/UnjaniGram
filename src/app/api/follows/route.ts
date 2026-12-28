import type { NextRequest } from "next/server";
import { apiOk } from "@/server/http/api-response";
import { createRouteHandler } from "@/server/http/route-handler";
import { followsService } from "@/server/modules/follows/follows.service";
import {
  followActionInputSchema,
  followPairBaseSchema,
} from "@/shared/schemas/follows.schema";

export const POST = createRouteHandler(async (request: NextRequest) => {
  // Use base schema so self-follow reaches followsService and returns 400 CANNOT_FOLLOW_SELF.
  const body = followActionInputSchema.parse(await request.json());
  const result = await followsService.followUser(body);
  return apiOk(result, 201);
});

export const DELETE = createRouteHandler(async (request: NextRequest) => {
  const body = followPairBaseSchema.parse(await request.json());
  const result = await followsService.unfollowUser(body);
  return apiOk(result);
});
