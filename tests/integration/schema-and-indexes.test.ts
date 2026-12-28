import { MongoServerError, ObjectId, type Db } from "mongodb";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { closeMongoClient, getMongoClient } from "@/server/db/client";
import {
  dropBenchmarkIndexes,
  ensureAllIndexes,
  ensureDatabaseInitialized,
} from "@/server/db/init";
import {
  COLLECTIONS,
  NOTIFICATION_TTL_SECONDS,
} from "@/shared/constants/domain.constants";

const TEST_DB_NAME = "unjanigram_test_schema";

const EXPECTED_INDEXES: Record<string, string[]> = {
  [COLLECTIONS.USERS]: ["users_username_unique", "users_email_unique"],
  [COLLECTIONS.POSTS]: [
    "posts_author_created_esr",
    "posts_created_hashtags_idx",
    "posts_hashtags_created_esr",
    "posts_location_2dsphere",
    "posts_content_hashtags_text",
  ],
  [COLLECTIONS.COMMENTS]: ["comments_post_created_esr"],
  [COLLECTIONS.FOLLOWS]: ["follows_pair_unique", "follows_following_created_esr"],
  [COLLECTIONS.NOTIFICATIONS]: [
    "notifications_created_ttl_30d",
    "notifications_recipient_read_created",
  ],
};

function buildSampleAuthor(userId: ObjectId) {
  return {
    userId,
    username: "rizky_if22",
    fullName: "Rizky Pratama",
    isVerified: true,
  };
}

function buildEmbeddedComment(index: number, authorId: ObjectId) {
  return {
    commentId: new ObjectId(),
    author: buildSampleAuthor(authorId),
    content: `Komentar uji ke-${index}`,
    createdAt: new Date(Date.now() + index * 1000),
  };
}

describe("schema validators and 12 ESR/TTL indexes", () => {
  let testDb: Db;

  beforeAll(async () => {
    const client = await getMongoClient();
    testDb = client.db(TEST_DB_NAME);
    await testDb.dropDatabase();
  });

  afterAll(async () => {
    if (testDb) {
      await testDb.dropDatabase();
    }
    await closeMongoClient();
  });

  test("creates all 5 collections, 12 named indexes, and is idempotent on repeat calls", async () => {
    const firstReport = await ensureDatabaseInitialized(testDb);
    const secondReport = await ensureDatabaseInitialized(testDb);

    expect(firstReport.ttlSeconds).toBe(NOTIFICATION_TTL_SECONDS);
    expect([...firstReport.collectionsEnsured].sort()).toEqual(
      Object.values(COLLECTIONS).sort()
    );
    expect([...secondReport.collectionsEnsured].sort()).toEqual(
      Object.values(COLLECTIONS).sort()
    );

    const actualCollections = (await testDb.listCollections().toArray()).map(
      (collection) => collection.name
    );
    expect(actualCollections.sort()).toEqual(Object.values(COLLECTIONS).sort());

    for (const [collectionName, expectedNames] of Object.entries(EXPECTED_INDEXES)) {
      const indexes = await testDb.collection(collectionName).indexes();
      const indexNames = indexes.map((idx) => idx.name);
      for (const expectedName of expectedNames) {
        expect(indexNames).toContain(expectedName);
      }
      expect(firstReport.indexesCreated[collectionName]).toEqual(
        expect.arrayContaining(expectedNames)
      );
    }
  });

  test("configures notifications_created_ttl_30d with expireAfterSeconds === 2592000", async () => {
    const indexes = await testDb.collection(COLLECTIONS.NOTIFICATIONS).indexes();
    const ttlIndex = indexes.find(
      (idx) => idx.name === "notifications_created_ttl_30d"
    );

    expect(ttlIndex).toBeDefined();
    expect(ttlIndex?.expireAfterSeconds).toBe(2592000);
  });

  test("rejects posts with 4 recentComments (code 121) and accepts 3 recentComments with undefined optional fields", async () => {
    const authorId = new ObjectId();
    const now = new Date();

    const invalidPost = {
      authorId,
      author: buildSampleAuthor(authorId),
      content: "Post tidak valid dengan 4 komentar ter-embed",
      mediaUrls: [],
      hashtags: ["unjani"],
      stats: { likesCount: 0, commentsCount: 4, sharesCount: 0 },
      recentComments: [1, 2, 3, 4].map((i) => buildEmbeddedComment(i, authorId)),
      createdAt: now,
      updatedAt: now,
    };

    let caughtError: unknown;
    try {
      await testDb.collection(COLLECTIONS.POSTS).insertOne(invalidPost);
    } catch (error) {
      caughtError = error;
    }

    expect(caughtError).toBeInstanceOf(MongoServerError);
    expect((caughtError as MongoServerError).code).toBe(121);

    const validPost = {
      authorId,
      author: { ...buildSampleAuthor(authorId), avatarUrl: undefined },
      content: "Post valid dengan 3 komentar ter-embed #unjani",
      mediaUrls: [],
      hashtags: ["unjani"],
      location: undefined,
      stats: { likesCount: 1, commentsCount: 3, sharesCount: 0 },
      recentComments: [1, 2, 3].map((i) => buildEmbeddedComment(i, authorId)),
      createdAt: now,
      updatedAt: now,
    };

    const insertResult = await testDb
      .collection(COLLECTIONS.POSTS)
      .insertOne(validPost);
    expect(insertResult.acknowledged).toBe(true);
  });

  test("rejects duplicate follows pair via unique index (code 11000)", async () => {
    const followerId = new ObjectId();
    const followingId = new ObjectId();
    const now = new Date();

    await testDb.collection(COLLECTIONS.FOLLOWS).insertOne({
      followerId,
      followingId,
      createdAt: now,
    });

    let caughtError: unknown;
    try {
      await testDb.collection(COLLECTIONS.FOLLOWS).insertOne({
        followerId,
        followingId,
        createdAt: now,
      });
    } catch (error) {
      caughtError = error;
    }

    expect(caughtError).toBeInstanceOf(MongoServerError);
    expect((caughtError as MongoServerError).code).toBe(11000);
  });

  test("drops benchmark secondary indexes on posts and restores all 12 indexes", async () => {
    await dropBenchmarkIndexes(testDb);

    const postsIndexesAfterDrop = await testDb
      .collection(COLLECTIONS.POSTS)
      .indexes();
    expect(postsIndexesAfterDrop.map((idx) => idx.name)).toEqual(["_id_"]);

    await ensureAllIndexes(testDb);

    for (const [collectionName, expectedNames] of Object.entries(EXPECTED_INDEXES)) {
      const indexes = await testDb.collection(collectionName).indexes();
      const indexNames = indexes.map((idx) => idx.name);
      for (const expectedName of expectedNames) {
        expect(indexNames).toContain(expectedName);
      }
    }
  });

  test("rejects explicit location: null in posts validator and email > 254 chars in users validator", async () => {
    const authorId = new ObjectId();
    const now = new Date();

    let postError: unknown;
    try {
      await testDb.collection(COLLECTIONS.POSTS).insertOne({
        authorId,
        author: buildSampleAuthor(authorId),
        content: "Post dengan location null eksplisit",
        mediaUrls: [],
        hashtags: ["unjani"],
        location: null,
        stats: { likesCount: 0, commentsCount: 0, sharesCount: 0 },
        recentComments: [],
        createdAt: now,
        updatedAt: now,
      });
    } catch (error) {
      postError = error;
    }

    expect(postError).toBeInstanceOf(MongoServerError);
    expect((postError as MongoServerError).code).toBe(121);

    let userError: unknown;
    try {
      await testDb.collection(COLLECTIONS.USERS).insertOne({
        username: "email_terlalu_panjang",
        fullName: "Pengguna Uji",
        email: `${"a".repeat(242)}@unjani.ac.id`,
        bio: "",
        isVerified: false,
        stats: { followersCount: 0, followingCount: 0, postsCount: 0 },
        createdAt: now,
        updatedAt: now,
      });
    } catch (error) {
      userError = error;
    }

    expect(userError).toBeInstanceOf(MongoServerError);
    expect((userError as MongoServerError).code).toBe(121);
  });

  test("recreates conflicting index options/specs in place (code 85/86)", async () => {
    const notificationsCol = testDb.collection(COLLECTIONS.NOTIFICATIONS);
    await notificationsCol.dropIndex("notifications_created_ttl_30d");
    await notificationsCol.createIndex(
      { createdAt: 1 },
      { name: "notifications_created_ttl_30d", expireAfterSeconds: 3600 }
    );

    await ensureAllIndexes(testDb);

    const indexes = await notificationsCol.indexes();
    const ttlIndex = indexes.find(
      (idx) => idx.name === "notifications_created_ttl_30d"
    );
    expect(ttlIndex?.expireAfterSeconds).toBe(NOTIFICATION_TTL_SECONDS);
  });
});
