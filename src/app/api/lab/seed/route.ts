import type { NextRequest } from "next/server";
import { apiOk } from "@/server/http/api-response";
import { createRouteHandler } from "@/server/http/route-handler";
import { seedService } from "@/server/modules/seed/seed.service";
import { seedLabBodySchema } from "@/shared/schemas/analytics.schema";

export const POST = createRouteHandler(async (request: NextRequest) => {
  const rawBody = await request.text();
  const body = seedLabBodySchema.parse(
    rawBody.trim().length > 0 ? JSON.parse(rawBody) : {}
  );
  const summary = await seedService.seedDatabase({ preset: body.preset });
  return apiOk(summary, 201);
});
