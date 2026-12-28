import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { usersService } from "@/server/modules/users/users.service";

export const ACTIVE_PERSONA_COOKIE = "unjanigram_active_user_id";
export const ACTIVE_PERSONA_HEADER = "x-active-user-id";

export async function readPreferredPersonaId(
  request?: NextRequest
): Promise<string | null> {
  if (request) {
    const headerValue = request.headers.get(ACTIVE_PERSONA_HEADER)?.trim();
    if (headerValue) return headerValue;
    return request.cookies.get(ACTIVE_PERSONA_COOKIE)?.value ?? null;
  }

  const cookieStore = await cookies();
  return cookieStore.get(ACTIVE_PERSONA_COOKIE)?.value ?? null;
}

export async function resolveActivePersonaId(
  request?: NextRequest
): Promise<string | null> {
  const preferredId = await readPreferredPersonaId(request);
  const { activeUser } = await usersService.listPersonaOptions(preferredId);
  return activeUser?.id ?? null;
}
