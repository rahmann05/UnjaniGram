import type { NextRequest } from "next/server";
import { apiOk } from "@/server/http/api-response";
import { createRouteHandler } from "@/server/http/route-handler";
import { benchmarkService } from "@/server/modules/benchmark/benchmark.service";
import { benchmarkExplainBodySchema } from "@/shared/schemas/analytics.schema";

export const POST = createRouteHandler(async (request: NextRequest) => {
  const rawBody = await request.text();
  const body = benchmarkExplainBodySchema.parse(
    rawBody.trim().length > 0 ? JSON.parse(rawBody) : {}
  );
  const report = await benchmarkService.runHomeFeedExplainBenchmark(
    body.userId
  );
  return apiOk(report);
});
