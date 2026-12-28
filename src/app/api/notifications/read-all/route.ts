import type { NextRequest } from "next/server";
import { apiOk } from "@/server/http/api-response";
import { createRouteHandler } from "@/server/http/route-handler";
import { notificationsService } from "@/server/modules/notifications/notifications.service";
import { markAllNotificationsReadBodySchema } from "@/shared/schemas/notifications.schema";

export const PATCH = createRouteHandler(async (request: NextRequest) => {
  const body = markAllNotificationsReadBodySchema.parse(await request.json());
  const result = await notificationsService.markAllRead(body.recipientId);
  return apiOk(result);
});
