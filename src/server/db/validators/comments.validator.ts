import type { Document } from "mongodb";
import { authorSnapshotJsonSchema } from "./posts.validator";

export const commentsValidator: Document = {
  $jsonSchema: {
    bsonType: "object",
    required: [
      "postId",
      "authorId",
      "author",
      "content",
      "likesCount",
      "createdAt",
    ],
    additionalProperties: false,
    properties: {
      _id: { bsonType: "objectId" },
      postId: { bsonType: "objectId" },
      authorId: { bsonType: "objectId" },
      author: authorSnapshotJsonSchema,
      content: { bsonType: "string", minLength: 1, maxLength: 500 },
      likesCount: { bsonType: ["int", "long", "double"], minimum: 0 },
      createdAt: { bsonType: "date" },
    },
  },
};
