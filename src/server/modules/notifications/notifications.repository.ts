import type { ClientSession, Db, Filter, ObjectId, WithId } from "mongodb";
import { getDb } from "@/server/db/client";
import { getCollections } from "@/server/db/collections";
import type { NotificationDoc } from "@/server/db/models";

export interface NotificationQueryOptions {
  session?: ClientSession;
  db?: Db;
}

export class NotificationsRepository {
  private async resolveDb(db?: Db): Promise<Db> {
    return db ?? (await getDb());
  }

  async insertNotification(
    doc: NotificationDoc,
    options: NotificationQueryOptions = {}
  ): Promise<WithId<NotificationDoc>> {
    const { notifications } = getCollections(await this.resolveDb(options.db));
    const result = await notifications.insertOne(doc, {
      session: options.session,
    });
    return { ...doc, _id: result.insertedId };
  }

  async countByRecipient(
    recipientId: ObjectId,
    options: NotificationQueryOptions = {}
  ): Promise<number> {
    const { notifications } = getCollections(await this.resolveDb(options.db));
    return notifications.countDocuments(
      { recipientId },
      { session: options.session }
    );
  }

  async listByRecipient(
    params: {
      recipientId: ObjectId;
      unreadOnly: boolean;
      page: number;
      pageSize: number;
    },
    options: NotificationQueryOptions = {}
  ): Promise<{
    items: WithId<NotificationDoc>[];
    totalItems: number;
    unreadCount: number;
  }> {
    const { notifications } = getCollections(await this.resolveDb(options.db));
    const filter: Filter<NotificationDoc> = { recipientId: params.recipientId };
    if (params.unreadOnly) {
      filter.isRead = false;
    }

    const skip = (params.page - 1) * params.pageSize;
    const [items, totalItems, unreadCount] = await Promise.all([
      notifications
        .find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(params.pageSize)
        .toArray(),
      notifications.countDocuments(filter),
      notifications.countDocuments({
        recipientId: params.recipientId,
        isRead: false,
      }),
    ]);

    return { items, totalItems, unreadCount };
  }

  async markOneRead(
    notificationId: ObjectId,
    recipientId?: ObjectId,
    options: NotificationQueryOptions = {}
  ): Promise<WithId<NotificationDoc> | null> {
    const { notifications } = getCollections(await this.resolveDb(options.db));
    const filter: Filter<NotificationDoc> = recipientId
      ? { _id: notificationId, recipientId }
      : { _id: notificationId };

    return notifications.findOneAndUpdate(
      filter,
      { $set: { isRead: true } },
      { returnDocument: "after", session: options.session }
    );
  }

  async markAllRead(
    recipientId: ObjectId,
    options: NotificationQueryOptions = {}
  ): Promise<number> {
    const { notifications } = getCollections(await this.resolveDb(options.db));
    const result = await notifications.updateMany(
      { recipientId, isRead: false },
      { $set: { isRead: true } },
      { session: options.session }
    );
    return result.modifiedCount;
  }
}

export const notificationsRepository = new NotificationsRepository();
