import type { Document } from "mongodb";

export const usersValidator: Document = {
  $jsonSchema: {
    bsonType: "object",
    required: [
      "username",
      "fullName",
      "email",
      "bio",
      "isVerified",
      "stats",
      "createdAt",
      "updatedAt",
    ],
    additionalProperties: false,
    properties: {
      _id: { bsonType: "objectId" },
      username: {
        bsonType: "string",
        pattern: "^[a-z0-9_]{3,30}$",
        description: "Username unik huruf kecil/angka/underscore 3-30 karakter",
      },
      fullName: { bsonType: "string", minLength: 2, maxLength: 80 },
      email: {
        bsonType: "string",
        maxLength: 254,
        pattern: "^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$",
      },
      bio: { bsonType: "string", maxLength: 240 },
      avatarUrl: { bsonType: ["string", "null"] },
      faculty: { bsonType: ["string", "null"], maxLength: 80 },
      isVerified: { bsonType: "bool" },
      stats: {
        bsonType: "object",
        required: ["followersCount", "followingCount", "postsCount"],
        additionalProperties: false,
        properties: {
          followersCount: { bsonType: ["int", "long", "double"], minimum: 0 },
          followingCount: { bsonType: ["int", "long", "double"], minimum: 0 },
          postsCount: { bsonType: ["int", "long", "double"], minimum: 0 },
        },
      },
      createdAt: { bsonType: "date" },
      updatedAt: { bsonType: "date" },
    },
  },
};
