import type { Collection, Db, Document, OptionalUnlessRequiredId } from "mongodb";
import { cacheService } from "@/server/cache/cache.service";
import { getDb } from "@/server/db/client";
import { getCollections } from "@/server/db/collections";
import { ensureDatabaseInitialized } from "@/server/db/init";
import { withDbMaintenanceLock } from "@/server/db/maintenance-lock";
import { CACHE_PREFIX } from "@/shared/constants/domain.constants";
import type { SeedSummaryDto } from "@/shared/types/dtos";
import {
  buildCampusSimulationDataset,
  type SeedPreset,
} from "./campus-dataset";

const DEFAULT_SEED_KEY = 20261221;
const INSERT_BATCH_SIZE = 2000;

export interface SeedOptions {
  preset?: SeedPreset;
  seedKey?: number;
  db?: Db;
}

async function insertInBatches<T extends Document>(
  collection: Collection<T>,
  docs: OptionalUnlessRequiredId<T>[]
): Promise<void> {
  for (let i = 0; i < docs.length; i += INSERT_BATCH_SIZE) {
    const batch = docs.slice(i, i + INSERT_BATCH_SIZE);
    if (batch.length > 0) {
      await collection.insertMany(batch);
    }
  }
}

export class SeedService {
  async seedDatabase(options: SeedOptions = {}): Promise<SeedSummaryDto> {
    return withDbMaintenanceLock(async () => {
      const startedAt = Date.now();
      const preset: SeedPreset = options.preset ?? "standard";
      const seedKey = options.seedKey ?? DEFAULT_SEED_KEY;
      const targetDb = options.db ?? (await getDb());

      await ensureDatabaseInitialized(targetDb);

      const { users, posts, comments, follows, notifications } =
        getCollections(targetDb);

      await Promise.all([
        notifications.deleteMany({}),
        comments.deleteMany({}),
        follows.deleteMany({}),
        posts.deleteMany({}),
        users.deleteMany({}),
      ]);

      const dataset = buildCampusSimulationDataset({ preset, seedKey });

      await insertInBatches(users, dataset.users);
      await insertInBatches(follows, dataset.follows);
      await insertInBatches(posts, dataset.posts);
      await insertInBatches(comments, dataset.comments);
      await insertInBatches(notifications, dataset.notifications);

      // Clear all derived Redis cache variants only when seeding the primary app database.
      if (!options.db) {
        await cacheService.delByPrefix(`${CACHE_PREFIX}:`);
      }

      return {
        preset,
        seedKey,
        counts: {
          users: dataset.users.length,
          posts: dataset.posts.length,
          comments: dataset.comments.length,
          follows: dataset.follows.length,
          notifications: dataset.notifications.length,
        },
        spamPostsCount: dataset.spamPostsCount,
        postsLast24hCount: dataset.postsLast24hCount,
        durationMs: Date.now() - startedAt,
        seededAt: new Date().toISOString(),
      };
    });
  }
}

export const seedService = new SeedService();
