import { connection } from "next/server";
import type { NextRequest } from "next/server";
import { apiOk } from "@/server/http/api-response";
import { createRouteHandler } from "@/server/http/route-handler";
import { benchmarkService } from "@/server/modules/benchmark/benchmark.service";

const handleGet = createRouteHandler(async () => {
  const collections = await benchmarkService.inspectCollectionsAndIndexes();
  return apiOk(collections);
});

export async function GET(request: NextRequest) {
  await connection();
  return handleGet(request, undefined);
}
