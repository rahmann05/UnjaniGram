import type { NextRequest } from "next/server";
import { apiOk } from "@/server/http/api-response";
import { createRouteHandler } from "@/server/http/route-handler";
import { notificationsService } from "@/server/modules/notifications/notifications.service";
import { objectIdStringSchema } from "@/shared/schemas/common.schema";

type ParamsContext = { params: Promise<{ id: string }> };

export const PATCH = createRouteHandler<ParamsContext>(
  async (request: NextRequest, context) => {
    const { id } = await context.params;
    const notificationId = objectIdStringSchema.parse(id);
    const recipientParam = request.nextUrl.searchParams.get("recipientId")?.trim();
    const recipientId = recipientParam
      ? objectIdStringSchema.parse(recipientParam)
      : undefined;
    const updated = await notificationsService.markRead(
      notificationId,
      recipientId
    );
    return apiOk(updated);
  }
);
