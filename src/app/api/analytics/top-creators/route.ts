import { connection } from "next/server";
import type { NextRequest } from "next/server";
import { apiOk } from "@/server/http/api-response";
import { createRouteHandler } from "@/server/http/route-handler";
import { analyticsService } from "@/server/modules/analytics/analytics.service";
import { topCreatorsQuerySchema } from "@/shared/schemas/analytics.schema";

const handleGet = createRouteHandler(async (request: NextRequest) => {
  const query = topCreatorsQuerySchema.parse(
    Object.fromEntries(request.nextUrl.searchParams.entries())
  );
  const result = await analyticsService.getTopCreators(query.limit, {
    bypassCache: query.fresh,
  });

  return apiOk(result.data, 200, {
    formula: "(likes * 1) + (comments * 2) + (shares * 3)",
    cacheHit: result.cacheHit,
    executionMs: result.executionMs,
  });
});

export async function GET(request: NextRequest) {
  await connection();
  return handleGet(request, undefined);
}
