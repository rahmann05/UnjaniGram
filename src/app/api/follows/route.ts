import type { NextRequest } from "next/server";
import { apiOk } from "@/server/http/api-response";
import { createRouteHandler } from "@/server/http/route-handler";
import { followsService } from "@/server/modules/follows/follows.service";
import {
  followActionBodySchema,
  unfollowActionBodySchema,
} from "@/shared/schemas/follows.schema";

export const POST = createRouteHandler(async (request: NextRequest) => {
  const body = followActionBodySchema.parse(await request.json());
  const result = await followsService.followUser(body);
  return apiOk(result, 201);
});

export const DELETE = createRouteHandler(async (request: NextRequest) => {
  const body = unfollowActionBodySchema.parse(await request.json());
  const result = await followsService.unfollowUser(body);
  return apiOk(result);
});
