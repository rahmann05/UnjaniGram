import { MongoServerError, type Db, type IndexDescription } from "mongodb";
import {
  COLLECTIONS,
  NOTIFICATION_TTL_SECONDS,
  type CollectionName,
} from "@/shared/constants/domain.constants";

export const COLLECTION_INDEX_SPECS: Record<CollectionName, IndexDescription[]> = {
  [COLLECTIONS.USERS]: [
    {
      name: "users_username_unique",
      key: { username: 1 },
      unique: true,
    },
    {
      name: "users_email_unique",
      key: { email: 1 },
      unique: true,
    },
  ],
  [COLLECTIONS.POSTS]: [
    {
      name: "posts_author_created_esr",
      key: { authorId: 1, createdAt: -1 },
    },
    {
      name: "posts_created_hashtags_idx",
      key: { createdAt: -1, hashtags: 1 },
    },
    {
      name: "posts_hashtags_created_esr",
      key: { hashtags: 1, createdAt: -1 },
    },
    {
      name: "posts_location_2dsphere",
      key: { location: "2dsphere" },
      sparse: true,
    },
    {
      name: "posts_content_hashtags_text",
      key: { content: "text", hashtags: "text" },
      weights: { hashtags: 5, content: 1 },
    },
  ],
  [COLLECTIONS.COMMENTS]: [
    {
      name: "comments_post_created_esr",
      key: { postId: 1, createdAt: -1 },
    },
  ],
  [COLLECTIONS.FOLLOWS]: [
    {
      name: "follows_pair_unique",
      key: { followerId: 1, followingId: 1 },
      unique: true,
    },
    {
      name: "follows_following_created_esr",
      key: { followingId: 1, createdAt: -1 },
    },
  ],
  [COLLECTIONS.NOTIFICATIONS]: [
    {
      name: "notifications_created_ttl_30d",
      key: { createdAt: 1 },
      expireAfterSeconds: NOTIFICATION_TTL_SECONDS,
    },
    {
      name: "notifications_recipient_read_created",
      key: { recipientId: 1, isRead: 1, createdAt: -1 },
    },
  ],
};

function isIndexConflictError(error: unknown): boolean {
  return (
    error instanceof MongoServerError &&
    (error.code === 85 || error.code === 86)
  );
}

export async function ensureAllIndexes(
  db: Db
): Promise<Record<string, string[]>> {
  const indexesCreated: Record<string, string[]> = {};

  for (const collectionName of Object.values(COLLECTIONS)) {
    const collection = db.collection(collectionName);
    const specs = COLLECTION_INDEX_SPECS[collectionName];

    try {
      indexesCreated[collectionName] = await collection.createIndexes(specs);
    } catch (error) {
      if (!isIndexConflictError(error)) throw error;

      const created: string[] = [];
      for (const spec of specs) {
        try {
          created.push(await collection.createIndex(spec.key, spec));
        } catch (specError) {
          if (!isIndexConflictError(specError) || !spec.name) throw specError;
          await collection.dropIndex(spec.name);
          created.push(await collection.createIndex(spec.key, spec));
        }
      }
      indexesCreated[collectionName] = created;
    }
  }

  return indexesCreated;
}

export async function dropBenchmarkIndexes(db: Db): Promise<void> {
  try {
    await db.collection(COLLECTIONS.POSTS).dropIndexes();
  } catch (error) {
    if (error instanceof MongoServerError && error.code === 26) {
      return;
    }
    throw error;
  }
}
