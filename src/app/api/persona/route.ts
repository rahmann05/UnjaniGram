import { connection } from "next/server";
import type { NextRequest } from "next/server";
import {
  ACTIVE_PERSONA_COOKIE,
  readPreferredPersonaId,
} from "@/server/http/active-persona";
import { apiOk } from "@/server/http/api-response";
import { createRouteHandler } from "@/server/http/route-handler";
import { usersService } from "@/server/modules/users/users.service";
import { setActivePersonaBodySchema } from "@/shared/schemas/users.schema";

const handleGet = createRouteHandler(async (request: NextRequest) => {
  const preferredId = await readPreferredPersonaId(request);
  const result = await usersService.listPersonaOptions(preferredId);
  return apiOk(result);
});

export async function GET(request: NextRequest) {
  await connection();
  return handleGet(request, undefined);
}

export const POST = createRouteHandler(async (request: NextRequest) => {
  const body = setActivePersonaBodySchema.parse(await request.json());
  const activeUser = await usersService.getUserById(body.userId);
  const response = apiOk({ activeUser });
  response.cookies.set(ACTIVE_PERSONA_COOKIE, activeUser.id, {
    path: "/",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 30,
  });
  return response;
});
