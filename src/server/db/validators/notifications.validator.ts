import type { Document } from "mongodb";
import { authorSnapshotJsonSchema } from "./posts.validator";

export const notificationsValidator: Document = {
  $jsonSchema: {
    bsonType: "object",
    required: [
      "recipientId",
      "actorId",
      "actor",
      "type",
      "message",
      "isRead",
      "createdAt",
    ],
    additionalProperties: false,
    properties: {
      _id: { bsonType: "objectId" },
      recipientId: { bsonType: "objectId" },
      actorId: { bsonType: "objectId" },
      actor: authorSnapshotJsonSchema,
      type: { enum: ["FOLLOW", "COMMENT", "LIKE", "SHARE", "SYSTEM"] },
      entityId: { bsonType: ["objectId", "null"] },
      message: { bsonType: "string", minLength: 1, maxLength: 280 },
      isRead: { bsonType: "bool" },
      createdAt: {
        bsonType: "date",
        description: "Diindeks dengan TTL expireAfterSeconds: 2592000 (30 hari)",
      },
    },
  },
};
