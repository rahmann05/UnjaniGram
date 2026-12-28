import dotenv from "dotenv";
import { closeRedisClient } from "../src/server/cache/redis.client";
import { closeMongoClient } from "../src/server/db/client";
import type { SeedPreset } from "../src/server/modules/seed/campus-dataset";
import { seedService } from "../src/server/modules/seed/seed.service";

dotenv.config({ path: ".env.local" });
dotenv.config({ path: ".env" });

function parsePreset(args: string[]): SeedPreset {
  const flag = args.find((arg) => arg.startsWith("--preset="));
  const value = flag?.split("=")[1]?.trim().toLowerCase();
  return value === "stress" ? "stress" : "standard";
}

async function main() {
  const preset = parsePreset(process.argv.slice(2));
  const summary = await seedService.seedDatabase({ preset });

  console.log("=== UnjaniGram Simulation Seed Summary ===");
  console.table({
    preset: summary.preset,
    seedKey: summary.seedKey,
    users: summary.counts.users,
    posts: summary.counts.posts,
    comments: summary.counts.comments,
    follows: summary.counts.follows,
    notifications: summary.counts.notifications,
    spamPosts: summary.spamPostsCount,
    postsLast24h: summary.postsLast24hCount,
    durationMs: summary.durationMs,
  });
}

main()
  .catch((error) => {
    console.error("Gagal melakukan seeding database UnjaniGram:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await Promise.all([closeMongoClient(), closeRedisClient()]);
  });
