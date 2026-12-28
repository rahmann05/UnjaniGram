import dotenv from "dotenv";
import { closeMongoClient } from "../src/server/db/client";
import { ensureDatabaseInitialized } from "../src/server/db/init";

dotenv.config({ path: ".env.local" });
dotenv.config({ path: ".env" });

async function main() {
  const report = await ensureDatabaseInitialized();

  console.log("=== UnjaniGram Database Initialization ===");
  console.log(
    `Collections ensured (${report.collectionsEnsured.length}): ${report.collectionsEnsured.join(", ")}`
  );
  console.log(
    `Notification TTL Index: ${report.ttlSeconds} seconds (${report.ttlSeconds / 86400} days)`
  );

  const rows = Object.entries(report.indexesCreated).flatMap(
    ([collection, names]) =>
      names.map((indexName) => ({
        collection,
        indexName,
      }))
  );

  console.table(rows);
  console.log(`Total indexes ensured: ${rows.length}`);
}

main()
  .catch((error) => {
    console.error("Gagal menginisialisasi database UnjaniGram:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeMongoClient();
  });
