import { connection } from "next/server";
import type { NextRequest } from "next/server";
import { resolveActivePersonaId } from "@/server/http/active-persona";
import { apiOk } from "@/server/http/api-response";
import { BadRequestError } from "@/server/http/errors";
import { createRouteHandler } from "@/server/http/route-handler";
import { analyticsService } from "@/server/modules/analytics/analytics.service";
import { feedQuerySchema } from "@/shared/schemas/analytics.schema";

const handleGet = createRouteHandler(async (request: NextRequest) => {
  const query = feedQuerySchema.parse(
    Object.fromEntries(request.nextUrl.searchParams.entries())
  );
  const userId = query.userId ?? (await resolveActivePersonaId(request));
  if (!userId) {
    throw new BadRequestError(
      "USER_ID_REQUIRED",
      "userId wajib diisi atau pilih akun aktif terlebih dahulu."
    );
  }

  const result = await analyticsService.getHomeFeed(userId, query.limit, {
    bypassCache: query.fresh,
  });

  return apiOk(result.data.items, 200, {
    followingCount: result.data.followingCount,
    returnedCount: result.data.items.length,
    cacheHit: result.cacheHit,
    executionMs: result.executionMs,
  });
});

export async function GET(request: NextRequest) {
  await connection();
  return handleGet(request, undefined);
}
