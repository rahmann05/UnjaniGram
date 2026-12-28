import type { WithId } from "mongodb";
import type { NotificationDoc } from "@/server/db/models";
import type { NotificationDto } from "@/shared/types/dtos";
import { toAuthorSnapshotDto } from "../users/users.mapper";

export function toNotificationDto(
  doc: WithId<NotificationDoc>
): NotificationDto {
  return {
    id: doc._id.toHexString(),
    recipientId: doc.recipientId.toHexString(),
    actorId: doc.actorId.toHexString(),
    actor: toAuthorSnapshotDto(doc.actor),
    type: doc.type,
    entityId: doc.entityId ? doc.entityId.toHexString() : undefined,
    message: doc.message,
    isRead: doc.isRead,
    createdAt: doc.createdAt.toISOString(),
  };
}
