import type { NextRequest } from "next/server";
import { apiOk } from "@/server/http/api-response";
import { createRouteHandler } from "@/server/http/route-handler";
import { notificationsService } from "@/server/modules/notifications/notifications.service";

type ParamsContext = { params: Promise<{ id: string }> };

export const PATCH = createRouteHandler<ParamsContext>(
  async (request: NextRequest, context) => {
    const { id } = await context.params;
    let recipientParam =
      request.nextUrl.searchParams.get("recipientId")?.trim() || undefined;

    if (!recipientParam) {
      const rawBody = await request.text();
      if (rawBody.trim().length > 0) {
        const parsedBody = JSON.parse(rawBody) as { recipientId?: unknown };
        if (typeof parsedBody.recipientId === "string") {
          recipientParam = parsedBody.recipientId.trim() || undefined;
        }
      }
    }

    const updated = await notificationsService.markRead(id, recipientParam);
    return apiOk(updated);
  }
);
