import { connection } from "next/server";
import type { NextRequest } from "next/server";
import { apiOk } from "@/server/http/api-response";
import { createRouteHandler } from "@/server/http/route-handler";
import { postsService } from "@/server/modules/posts/posts.service";
import {
  createPostBodySchema,
  listPostsQuerySchema,
} from "@/shared/schemas/posts.schema";

const handleGet = createRouteHandler(async (request: NextRequest) => {
  const query = listPostsQuerySchema.parse(
    Object.fromEntries(request.nextUrl.searchParams.entries())
  );
  const result = await postsService.listPosts(query);
  return apiOk(result.items, 200, { ...result.meta });
});

export async function GET(request: NextRequest) {
  await connection();
  return handleGet(request, undefined);
}

export const POST = createRouteHandler(async (request: NextRequest) => {
  const body = createPostBodySchema.parse(await request.json());
  const created = await postsService.createPost(body);
  return apiOk(created, 201);
});
