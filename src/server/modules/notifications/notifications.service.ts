import type { Db } from "mongodb";
import { parseObjectId } from "@/server/db/object-id";
import { NotFoundError } from "@/server/http/errors";
import { NOTIFICATION_TTL_SECONDS } from "@/shared/constants/domain.constants";
import type { PaginationMeta } from "@/shared/types/api.types";
import type { NotificationDto } from "@/shared/types/dtos";
import { toNotificationDto } from "./notifications.mapper";
import {
  notificationsRepository,
  type NotificationsRepository,
} from "./notifications.repository";

export class NotificationsService {
  constructor(
    private readonly repository: NotificationsRepository = notificationsRepository,
    private readonly targetDb?: Db
  ) {}

  async listForRecipient(
    recipientId: string,
    query: { unreadOnly?: boolean; page?: number; pageSize?: number } = {}
  ): Promise<{
    data: { items: NotificationDto[]; unreadCount: number; ttlSeconds: number };
    meta: PaginationMeta;
  }> {
    const recipientOid = parseObjectId(recipientId);
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const unreadOnly = query.unreadOnly ?? false;

    const { items, totalItems, unreadCount } =
      await this.repository.listByRecipient(
        { recipientId: recipientOid, unreadOnly, page, pageSize },
        { db: this.targetDb }
      );

    return {
      data: {
        items: items.map(toNotificationDto),
        unreadCount,
        ttlSeconds: NOTIFICATION_TTL_SECONDS,
      },
      meta: {
        page,
        pageSize,
        totalItems,
        totalPages: Math.max(1, Math.ceil(totalItems / pageSize)),
      },
    };
  }

  async markRead(
    notificationId: string,
    recipientId?: string
  ): Promise<NotificationDto> {
    const notifOid = parseObjectId(notificationId);
    const recipientOid = recipientId ? parseObjectId(recipientId) : undefined;
    const updated = await this.repository.markOneRead(notifOid, recipientOid, {
      db: this.targetDb,
    });

    if (!updated) {
      throw new NotFoundError(
        "NOTIFICATION_NOT_FOUND",
        "Notifikasi tidak ditemukan."
      );
    }

    return toNotificationDto(updated);
  }

  async markAllRead(
    recipientId: string
  ): Promise<{ recipientId: string; modifiedCount: number }> {
    const recipientOid = parseObjectId(recipientId);
    const modifiedCount = await this.repository.markAllRead(recipientOid, {
      db: this.targetDb,
    });
    return { recipientId, modifiedCount };
  }
}

export const notificationsService = new NotificationsService();
