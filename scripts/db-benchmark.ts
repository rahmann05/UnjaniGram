import dotenv from "dotenv";
import { closeMongoClient, getDb } from "../src/server/db/client";
import { benchmarkService } from "../src/server/modules/benchmark/benchmark.service";
import { seedService } from "../src/server/modules/seed/seed.service";
import { COLLECTIONS } from "../src/shared/constants/domain.constants";

dotenv.config({ path: ".env.local" });
dotenv.config({ path: ".env" });

async function main() {
  const db = await getDb();
  const postsCount = await db.collection(COLLECTIONS.POSTS).countDocuments();
  if (postsCount === 0) {
    console.log("Koleksi posts kosong — mengisi dataset simulasi 'standard'...");
    await seedService.seedDatabase({ preset: "standard" });
  }

  const report = await benchmarkService.runHomeFeedExplainBenchmark();

  console.log("=== UnjaniGram Home Feed .explain('executionStats') Benchmark ===");
  console.log(`Query: ${report.queryLabel}`);
  console.table([
    {
      phase: "Before Index",
      stage: report.beforeIndex.stage,
      indexName: report.beforeIndex.indexName ?? "(none)",
      docsExamined: report.beforeIndex.totalDocsExamined,
      keysExamined: report.beforeIndex.totalKeysExamined,
      nReturned: report.beforeIndex.nReturned,
      executionTimeMs: report.beforeIndex.executionTimeMillis,
    },
    {
      phase: "After Index (ESR)",
      stage: report.afterIndex.stage,
      indexName: report.afterIndex.indexName ?? "(none)",
      docsExamined: report.afterIndex.totalDocsExamined,
      keysExamined: report.afterIndex.totalKeysExamined,
      nReturned: report.afterIndex.nReturned,
      executionTimeMs: report.afterIndex.executionTimeMillis,
    },
  ]);
  console.log(
    `Pengurangan dokumen dipindai: ${report.docsReductionPercent}% | Delta waktu: ${report.timeDeltaMs} ms`
  );
}

main()
  .catch((error) => {
    console.error("Gagal menjalankan benchmark .explain:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeMongoClient();
  });
