import { MongoServerError, type ClientSession, type Db } from "mongodb";
import { getDb, getMongoClient } from "./client";

export class TransactionNotSupportedError extends Error {
  constructor(message?: string) {
    super(
      message ??
        "MongoDB saat ini berjalan dalam mode standalone (bukan Replica Set), sehingga multi-document ACID Transaction tidak didukung. Jalankan '.\\scripts\\start-local-rs.ps1' atau 'docker compose up -d' lalu arahkan MONGODB_URI ke port 27018 (replicaSet=rs0)."
    );
    this.name = "TransactionNotSupportedError";
  }
}

export async function withMongoTransaction<T>(
  operation: (ctx: { session: ClientSession; db: Db }) => Promise<T>,
  targetDb?: Db
): Promise<T> {
  const client = await getMongoClient();
  const db = targetDb ?? (await getDb());
  const session = client.startSession();

  try {
    let result!: T;
    await session.withTransaction(
      async () => {
        result = await operation({ session, db });
      },
      {
        readConcern: { level: "local" },
        writeConcern: { w: "majority" },
        readPreference: "primary",
      }
    );
    return result;
  } catch (error) {
    if (
      error instanceof MongoServerError &&
      (error.code === 20 || error.codeName === "IllegalOperation") &&
      /transaction/i.test(error.message)
    ) {
      throw new TransactionNotSupportedError();
    }
    throw error;
  } finally {
    await session.endSession();
  }
}
