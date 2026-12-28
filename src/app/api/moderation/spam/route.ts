import { connection } from "next/server";
import type { NextRequest } from "next/server";
import { apiOk } from "@/server/http/api-response";
import { createRouteHandler } from "@/server/http/route-handler";
import { moderationService } from "@/server/modules/moderation/moderation.service";
import { extractTagsFromSearchParams } from "@/shared/schemas/moderation.schema";

const handleGet = createRouteHandler(async (request: NextRequest) => {
  const tagsParam = extractTagsFromSearchParams(request.nextUrl.searchParams);
  const preview = await moderationService.previewBannedPosts(tagsParam);
  return apiOk(preview);
});

export async function GET(request: NextRequest) {
  await connection();
  return handleGet(request, undefined);
}

export const DELETE = createRouteHandler(async (request: NextRequest) => {
  const tagsParam = extractTagsFromSearchParams(request.nextUrl.searchParams);
  const report = await moderationService.purgeBannedPosts(tagsParam);
  return apiOk(report);
});
