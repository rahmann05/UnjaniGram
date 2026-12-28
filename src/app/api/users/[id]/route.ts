import { connection } from "next/server";
import type { NextRequest } from "next/server";
import { resolveActivePersonaId } from "@/server/http/active-persona";
import { apiOk } from "@/server/http/api-response";
import { createRouteHandler } from "@/server/http/route-handler";
import { usersService } from "@/server/modules/users/users.service";

type ParamsContext = { params: Promise<{ id: string }> };

const handleGet = createRouteHandler<ParamsContext>(
  async (request: NextRequest, context) => {
    const { id } = await context.params;
    const viewerParam = request.nextUrl.searchParams.get("viewerId")?.trim();
    const viewerId = viewerParam || (await resolveActivePersonaId(request)) || undefined;
    const profile = await usersService.getUserProfile(id, viewerId);
    return apiOk(profile);
  }
);

export async function GET(request: NextRequest, context: ParamsContext) {
  await connection();
  return handleGet(request, context);
}
