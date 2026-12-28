import type { Document } from "mongodb";

export const followsValidator: Document = {
  $jsonSchema: {
    bsonType: "object",
    required: ["followerId", "followingId", "createdAt"],
    additionalProperties: false,
    properties: {
      _id: { bsonType: "objectId" },
      followerId: { bsonType: "objectId" },
      followingId: { bsonType: "objectId" },
      createdAt: { bsonType: "date" },
    },
  },
};
