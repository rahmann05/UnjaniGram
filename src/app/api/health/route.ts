import { connection } from "next/server";
import type { NextRequest } from "next/server";
import { apiOk } from "@/server/http/api-response";
import { createRouteHandler } from "@/server/http/route-handler";
import { healthService } from "@/server/modules/health/health.service";

const handleGet = createRouteHandler(async () => {
  const health = await healthService.getSystemHealth();
  return apiOk(health, health.connected ? 200 : 503);
});

export async function GET(request: NextRequest) {
  await connection();
  return handleGet(request, undefined);
}
