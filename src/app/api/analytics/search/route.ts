import { connection } from "next/server";
import type { NextRequest } from "next/server";
import { apiOk } from "@/server/http/api-response";
import { createRouteHandler } from "@/server/http/route-handler";
import { analyticsService } from "@/server/modules/analytics/analytics.service";
import { searchPostsQuerySchema } from "@/shared/schemas/analytics.schema";

const handleGet = createRouteHandler(async (request: NextRequest) => {
  const query = searchPostsQuerySchema.parse(
    Object.fromEntries(request.nextUrl.searchParams.entries())
  );
  const result = await analyticsService.searchMostPopular(query);

  return apiOk(result.data, 200, {
    mode: result.mode,
    query: result.query,
    hashtag: result.hashtag,
    executionMs: result.executionMs,
  });
});

export async function GET(request: NextRequest) {
  await connection();
  return handleGet(request, undefined);
}
