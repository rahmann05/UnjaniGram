import { MongoClient, type Db } from "mongodb";
import { getServerEnv } from "@/server/config/env";

declare global {
  var __mongoClientPromise: Promise<MongoClient> | undefined;
}

export async function getMongoClient(): Promise<MongoClient> {
  if (globalThis.__mongoClientPromise) {
    return globalThis.__mongoClientPromise;
  }

  const { MONGODB_URI } = getServerEnv();
  const client = new MongoClient(MONGODB_URI, {
    maxPoolSize: 20,
    minPoolSize: 1,
    serverSelectionTimeoutMS: 5000,
    connectTimeoutMS: 5000,
    ignoreUndefined: true,
  });

  const promise = client.connect().catch((error) => {
    globalThis.__mongoClientPromise = undefined;
    throw error;
  });

  globalThis.__mongoClientPromise = promise;
  return promise;
}

export async function getDb(): Promise<Db> {
  const client = await getMongoClient();
  const { MONGODB_DB_NAME } = getServerEnv();
  return client.db(MONGODB_DB_NAME);
}

export async function closeMongoClient(): Promise<void> {
  if (!globalThis.__mongoClientPromise) return;
  const client = await globalThis.__mongoClientPromise;
  globalThis.__mongoClientPromise = undefined;
  await client.close();
}
