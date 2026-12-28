import type { Document } from "mongodb";
import { RECENT_COMMENTS_LIMIT } from "@/shared/constants/domain.constants";

export const authorSnapshotJsonSchema: Document = {
  bsonType: "object",
  required: ["userId", "username", "fullName"],
  additionalProperties: false,
  properties: {
    userId: { bsonType: "objectId" },
    username: { bsonType: "string" },
    fullName: { bsonType: "string" },
    avatarUrl: { bsonType: ["string", "null"] },
    isVerified: { bsonType: "bool" },
  },
};

export const postsValidator: Document = {
  $jsonSchema: {
    bsonType: "object",
    required: [
      "authorId",
      "author",
      "content",
      "mediaUrls",
      "hashtags",
      "stats",
      "recentComments",
      "createdAt",
      "updatedAt",
    ],
    additionalProperties: false,
    properties: {
      _id: { bsonType: "objectId" },
      authorId: { bsonType: "objectId" },
      author: authorSnapshotJsonSchema,
      content: { bsonType: "string", minLength: 1, maxLength: 1000 },
      mediaUrls: {
        bsonType: "array",
        maxItems: 4,
        items: { bsonType: "string" },
      },
      hashtags: {
        bsonType: "array",
        maxItems: 20,
        items: { bsonType: "string", pattern: "^[a-z0-9_]{1,50}$" },
      },
      location: {
        bsonType: ["object", "null"],
        required: ["type", "coordinates", "placeName"],
        additionalProperties: false,
        properties: {
          type: { enum: ["Point"] },
          coordinates: {
            bsonType: "array",
            minItems: 2,
            maxItems: 2,
            items: { bsonType: ["double", "int", "long"] },
            description: "GeoJSON [longitude (-180..180), latitude (-90..90)]",
          },
          placeName: { bsonType: "string", minLength: 2, maxLength: 120 },
        },
      },
      stats: {
        bsonType: "object",
        required: ["likesCount", "commentsCount", "sharesCount"],
        additionalProperties: false,
        properties: {
          likesCount: { bsonType: ["int", "long", "double"], minimum: 0 },
          commentsCount: { bsonType: ["int", "long", "double"], minimum: 0 },
          sharesCount: { bsonType: ["int", "long", "double"], minimum: 0 },
        },
      },
      recentComments: {
        bsonType: "array",
        maxItems: RECENT_COMMENTS_LIMIT,
        description: "Subset Pattern: wajib maksimal 3 komentar terbaru",
        items: {
          bsonType: "object",
          required: ["commentId", "author", "content", "createdAt"],
          additionalProperties: false,
          properties: {
            commentId: { bsonType: "objectId" },
            author: authorSnapshotJsonSchema,
            content: { bsonType: "string", minLength: 1, maxLength: 500 },
            createdAt: { bsonType: "date" },
          },
        },
      },
      createdAt: { bsonType: "date" },
      updatedAt: { bsonType: "date" },
    },
  },
};
