import type { Db, Document } from "mongodb";
import {
  COLLECTIONS,
  NOTIFICATION_TTL_SECONDS,
  type CollectionName,
} from "@/shared/constants/domain.constants";
import { getDb } from "./client";
import { dropBenchmarkIndexes, ensureAllIndexes } from "./indexes";
import { commentsValidator } from "./validators/comments.validator";
import { followsValidator } from "./validators/follows.validator";
import { notificationsValidator } from "./validators/notifications.validator";
import { postsValidator } from "./validators/posts.validator";
import { usersValidator } from "./validators/users.validator";

export interface DatabaseInitReport {
  collectionsEnsured: string[];
  indexesCreated: Record<string, string[]>;
  ttlSeconds: number;
}

export const COLLECTION_VALIDATORS: Record<CollectionName, Document> = {
  [COLLECTIONS.USERS]: usersValidator,
  [COLLECTIONS.POSTS]: postsValidator,
  [COLLECTIONS.COMMENTS]: commentsValidator,
  [COLLECTIONS.FOLLOWS]: followsValidator,
  [COLLECTIONS.NOTIFICATIONS]: notificationsValidator,
};

export async function ensureDatabaseInitialized(
  db?: Db
): Promise<DatabaseInitReport> {
  const targetDb = db ?? (await getDb());
  const existingCollections = await targetDb
    .listCollections({}, { nameOnly: true })
    .toArray();
  const existingNames = new Set(existingCollections.map((c) => c.name));

  const collectionsEnsured: string[] = [];

  for (const collectionName of Object.values(COLLECTIONS)) {
    const validator = COLLECTION_VALIDATORS[collectionName];

    if (existingNames.has(collectionName)) {
      await targetDb.command({
        collMod: collectionName,
        validator,
        validationLevel: "strict",
        validationAction: "error",
      });
    } else {
      await targetDb.createCollection(collectionName, {
        validator,
        validationLevel: "strict",
        validationAction: "error",
      });
    }

    collectionsEnsured.push(collectionName);
  }

  const indexesCreated = await ensureAllIndexes(targetDb);

  return {
    collectionsEnsured,
    indexesCreated,
    ttlSeconds: NOTIFICATION_TTL_SECONDS,
  };
}

export { dropBenchmarkIndexes, ensureAllIndexes };
