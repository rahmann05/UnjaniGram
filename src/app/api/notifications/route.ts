import { connection } from "next/server";
import type { NextRequest } from "next/server";
import { resolveActivePersonaId } from "@/server/http/active-persona";
import { apiOk } from "@/server/http/api-response";
import { BadRequestError } from "@/server/http/errors";
import { createRouteHandler } from "@/server/http/route-handler";
import { notificationsService } from "@/server/modules/notifications/notifications.service";
import { listNotificationsQuerySchema } from "@/shared/schemas/notifications.schema";

const handleGet = createRouteHandler(async (request: NextRequest) => {
  const query = listNotificationsQuerySchema.parse(
    Object.fromEntries(request.nextUrl.searchParams.entries())
  );
  const recipientId =
    query.recipientId ?? (await resolveActivePersonaId(request));

  if (!recipientId) {
    throw new BadRequestError(
      "RECIPIENT_REQUIRED",
      "recipientId wajib diisi atau pilih akun aktif terlebih dahulu."
    );
  }

  const result = await notificationsService.listForRecipient(recipientId, {
    unreadOnly: query.unreadOnly,
    page: query.page,
    pageSize: query.pageSize,
  });
  return apiOk(result.data, 200, { ...result.meta });
});

export async function GET(request: NextRequest) {
  await connection();
  return handleGet(request, undefined);
}
