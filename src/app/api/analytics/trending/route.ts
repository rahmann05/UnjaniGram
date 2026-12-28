import { connection } from "next/server";
import type { NextRequest } from "next/server";
import { apiOk } from "@/server/http/api-response";
import { createRouteHandler } from "@/server/http/route-handler";
import { analyticsService } from "@/server/modules/analytics/analytics.service";
import { trendingQuerySchema } from "@/shared/schemas/analytics.schema";

const handleGet = createRouteHandler(async (request: NextRequest) => {
  const query = trendingQuerySchema.parse(
    Object.fromEntries(request.nextUrl.searchParams.entries())
  );
  const result = await analyticsService.getTrendingHashtags(
    query.hours,
    query.limit,
    { bypassCache: query.fresh }
  );

  return apiOk(result.data, 200, {
    windowHours: query.hours,
    cacheHit: result.cacheHit,
    executionMs: result.executionMs,
  });
});

export async function GET(request: NextRequest) {
  await connection();
  return handleGet(request, undefined);
}
