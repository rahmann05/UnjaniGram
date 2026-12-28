import { describe, expect, test } from "vitest";
import { CACHE_KEYS } from "@/server/cache/cache-keys";
import {
  CAMPUS_LOCATIONS,
  findCampusLocationById,
} from "@/shared/constants/campus-locations";
import {
  benchmarkExplainBodySchema,
  feedQuerySchema,
  searchPostsQuerySchema,
  seedLabBodySchema,
  topCreatorsQuerySchema,
  trendingQuerySchema,
} from "@/shared/schemas/analytics.schema";
import { createCommentBodySchema } from "@/shared/schemas/comments.schema";
import { followActionBodySchema } from "@/shared/schemas/follows.schema";
import { purgeSpamQuerySchema } from "@/shared/schemas/moderation.schema";
import { listNotificationsQuerySchema } from "@/shared/schemas/notifications.schema";
import { createPostBodySchema, listPostsQuerySchema } from "@/shared/schemas/posts.schema";
import { createUserBodySchema } from "@/shared/schemas/users.schema";
import {
  formatCompactNumber,
  formatGeoCoordinates,
  formatRelativeTimeId,
  formatRemainingTtlDays,
} from "@/shared/utils/formatters";
import {
  escapeMongoRegex,
  extractNormalizedHashtags,
} from "@/shared/utils/hashtags";

const USER_A = "65f0c0ffee65f0c0ffee6501";
const USER_B = "65f0c0ffee65f0c0ffee6502";

describe("hashtag parser and regex sanitizer", () => {
  test("extracts, lowercases, strips punctuation, deduplicates, and caps hashtags", () => {
    expect(
      extractNormalizedHashtags("Halo #Unjani #UNJANI #NoSQL!", [
        "  ##Kampus_Cimahi ",
        "#tidak-valid!",
      ])
    ).toEqual(["unjani", "nosql", "kampus_cimahi"]);

    expect(
      extractNormalizedHashtags(
        "Baca https://unjani.ac.id/info#jadwal dan foo#bar (#Resmi) #Unjani"
      )
    ).toEqual(["resmi", "unjani"]);

    const manyTags = Array.from({ length: 25 }, (_, i) => `#tag${i}`).join(" ");
    expect(extractNormalizedHashtags(manyTags)).toHaveLength(20);
  });

  test("escapes MongoDB regex special characters safely", () => {
    const raw = "c++ [nosql] (db)?";
    const escaped = escapeMongoRegex(raw);
    const regex = new RegExp(escaped, "i");

    expect(regex.test("Belajar C++ [NoSQL] (db)? di lab")).toBe(true);
    expect(regex.test("Belajar c nosql db di lab")).toBe(false);
  });
});

describe("campus locations and formatters", () => {
  test("provides Unjani Cimahi & Bandung presets with valid [lng, lat] coordinates", () => {
    expect(CAMPUS_LOCATIONS.length).toBeGreaterThanOrEqual(8);

    for (const loc of CAMPUS_LOCATIONS) {
      const [lng, lat] = loc.coordinates;
      expect(lng).toBeGreaterThanOrEqual(107);
      expect(lng).toBeLessThanOrEqual(108);
      expect(lat).toBeGreaterThanOrEqual(-7);
      expect(lat).toBeLessThanOrEqual(-6);
    }

    const hindarto = findCampusLocationById("gedung-hindarto-fsi");
    expect(hindarto?.coordinates).toEqual([107.5296, -6.8879]);
  });

  test("formats numbers, relative time, coordinates, and remaining TTL days in Indonesian", () => {
    expect(formatCompactNumber(950)).toBe("950");
    expect(formatCompactNumber(1500)).toBe("1,5 rb");
    expect(formatCompactNumber(12000)).toBe("12 rb");
    expect(formatCompactNumber(999_999)).toBe("1 jt");
    expect(formatCompactNumber(1250000)).toBe("1,3 jt");
    expect(formatCompactNumber(999_999_999)).toBe("1 M");
    expect(formatCompactNumber(Number.NaN)).toBe("0");
    expect(formatCompactNumber(Number.POSITIVE_INFINITY)).toBe("0");

    const now = new Date("2026-12-28T09:00:00.000Z");
    expect(formatRelativeTimeId("2026-12-28T08:59:30.000Z", now)).toBe("baru saja");
    expect(formatRelativeTimeId("2026-12-28T08:48:00.000Z", now)).toBe("12 mnt lalu");
    expect(formatRelativeTimeId("2026-12-28T06:00:00.000Z", now)).toBe("3 jam lalu");
    expect(formatRelativeTimeId("2026-12-26T09:00:00.000Z", now)).toBe("2 hari lalu");
    expect(formatRelativeTimeId("2026-12-28T09:15:00.000Z", now)).toBe("dalam 15 mnt");
    expect(formatRelativeTimeId("2026-09-28T09:00:00.000Z", now)).toBe("3 bln lalu");
    expect(formatRelativeTimeId("2024-12-28T09:00:00.000Z", now)).toBe("2 thn lalu");

    expect(formatGeoCoordinates([107.52961, -6.88792])).toBe("107.5296, -6.8879");

    expect(formatRemainingTtlDays("2026-12-26T09:00:00.000Z", 2592000, now)).toBe(28);
    expect(formatRemainingTtlDays("2026-11-01T09:00:00.000Z", 2592000, now)).toBe(0);
  });
});

describe("domain Zod schemas", () => {
  test("validates and normalizes createUserBodySchema", () => {
    const parsed = createUserBodySchema.parse({
      username: "  Aldi_IF24  ",
      fullName: "Aldi Firmansyah",
      email: "  Aldi.IF24@Unjani.ac.id ",
      bio: "Mahasiswa Informatika",
    });

    expect(parsed.username).toBe("aldi_if24");
    expect(parsed.email).toBe("aldi.if24@unjani.ac.id");
    expect(parsed.isVerified).toBe(false);

    expect(
      createUserBodySchema.safeParse({
        username: "AB",
        fullName: "Aldi",
        email: "aldi@unjani.ac.id",
        bio: "",
      }).success
    ).toBe(false);

    expect(
      createUserBodySchema.safeParse({
        username: "user spasi",
        fullName: "Aldi",
        email: "bukan-email",
        bio: "",
      }).success
    ).toBe(false);

    expect(
      createUserBodySchema.safeParse({
        username: "aldi_if24",
        fullName: "Aldi",
        email: `${"a".repeat(242)}@unjani.ac.id`,
        bio: "",
      }).success
    ).toBe(false);
  });

  test("validates GeoJSON bounds, media limit, and content length in createPostBodySchema", () => {
    const parsed = createPostBodySchema.parse({
      authorId: USER_A,
      content: "Belajar #MongoDB di Lab FSI",
      location: {
        placeName: "Gedung Hindarto FSI",
        coordinates: [107.5296, -6.8879],
      },
    });

    expect(parsed.location?.type).toBe("Point");
    expect(parsed.mediaUrls).toEqual([]);

    expect(
      createPostBodySchema.safeParse({
        authorId: USER_A,
        content: "Koordinat longitude invalid",
        location: { placeName: "Invalid", coordinates: [200, -6.88] },
      }).success
    ).toBe(false);

    expect(
      createPostBodySchema.safeParse({
        authorId: USER_A,
        content: "Koordinat latitude invalid",
        location: { placeName: "Invalid", coordinates: [107.52, 95] },
      }).success
    ).toBe(false);

    expect(
      createPostBodySchema.safeParse({
        authorId: USER_A,
        content: "Terlalu banyak media",
        mediaUrls: ["1", "2", "3", "4", "5"].map((n) => `https://example.com/${n}.jpg`),
      }).success
    ).toBe(false);

    expect(
      createPostBodySchema.safeParse({
        authorId: USER_A,
        content: "a".repeat(1001),
      }).success
    ).toBe(false);

    expect(
      createPostBodySchema.parse({
        authorId: USER_A,
        content: "Post dengan tag tambahan",
        extraHashtags: ["#Kampus_Unjani"],
      }).extraHashtags
    ).toEqual(["kampus_unjani"]);

    expect(
      createPostBodySchema.safeParse({
        authorId: USER_A,
        content: "Tag tambahan invalid",
        extraHashtags: ["invalid-tag!"],
      }).success
    ).toBe(false);

    expect(
      createPostBodySchema.safeParse({
        authorId: USER_A,
        content: "Tag kosong",
        hashtags: [""],
      }).success
    ).toBe(false);
  });

  test("validates createCommentBodySchema trims and enforces 1..500 chars", () => {
    expect(
      createCommentBodySchema.parse({
        authorId: USER_A,
        content: "  Mantap sekali!  ",
      }).content
    ).toBe("Mantap sekali!");

    expect(
      createCommentBodySchema.safeParse({ authorId: USER_A, content: "   " }).success
    ).toBe(false);
    expect(
      createCommentBodySchema.safeParse({
        authorId: USER_A,
        content: "x".repeat(501),
      }).success
    ).toBe(false);
  });

  test("rejects self-follow and defaults simulateFailure to false", () => {
    const valid = followActionBodySchema.parse({
      followerId: USER_A,
      followingId: USER_B,
    });
    expect(valid.simulateFailure).toBe(false);

    const selfFollow = followActionBodySchema.safeParse({
      followerId: USER_A,
      followingId: USER_A,
    });
    expect(selfFollow.success).toBe(false);
    expect(selfFollow.error?.issues[0]?.message).toBe(
      "Anda tidak dapat mengikuti akun sendiri."
    );
  });

  test("defaults and normalizes purgeSpamQuerySchema and rejects invalid-only or oversized tags", () => {
    expect(purgeSpamQuerySchema.parse({})).toEqual({
      tags: ["spam", "judol"],
    });
    expect(purgeSpamQuerySchema.parse({ tags: "Spam,#JUDOL,promo" })).toEqual({
      tags: ["spam", "judol", "promo"],
    });
    expect(
      purgeSpamQuerySchema.safeParse({ tags: "invalid-tag!,!!!" }).success
    ).toBe(false);
    expect(purgeSpamQuerySchema.safeParse({ tags: "   " }).success).toBe(false);
    expect(
      purgeSpamQuerySchema.safeParse({ tags: "a".repeat(501) }).success
    ).toBe(false);
    expect(
      purgeSpamQuerySchema.safeParse({
        tags: Array.from({ length: 21 }, (_, i) => `tag${i}`).join(","),
      }).success
    ).toBe(false);
  });

  test("rejects non-http(s) URLs for avatarUrl and mediaUrls", () => {
    expect(
      createUserBodySchema.safeParse({
        username: "aldi_if24",
        fullName: "Aldi Firmansyah",
        email: "aldi.if24@unjani.ac.id",
        avatarUrl: "javascript:alert(1)",
      }).success
    ).toBe(false);

    expect(
      createUserBodySchema.safeParse({
        username: "aldi_if24",
        fullName: "Aldi Firmansyah",
        email: "aldi.if24@unjani.ac.id",
        avatarUrl: "https://example.com/avatar.png",
      }).success
    ).toBe(true);

    expect(
      createPostBodySchema.safeParse({
        authorId: USER_A,
        content: "Media berbahaya",
        mediaUrls: ["data:text/html,<script>alert(1)</script>"],
      }).success
    ).toBe(false);

    expect(
      createPostBodySchema.safeParse({
        authorId: USER_A,
        content: "Media aman",
        mediaUrls: ["https://picsum.photos/seed/unjani/800/500"],
      }).success
    ).toBe(true);
  });

  test("parses boolean and hashtag query strings accurately", () => {
    expect(feedQuerySchema.parse({ fresh: "false" }).fresh).toBe(false);
    expect(feedQuerySchema.parse({ fresh: "FALSE" }).fresh).toBe(false);
    expect(feedQuerySchema.parse({ fresh: "" }).fresh).toBe(false);
    expect(feedQuerySchema.parse({ fresh: "true" }).fresh).toBe(true);
    expect(feedQuerySchema.parse({ fresh: "TRUE" }).fresh).toBe(true);
    expect(feedQuerySchema.safeParse({ fresh: "bukan-bool" }).success).toBe(false);
    expect(trendingQuerySchema.parse({ fresh: "false" }).fresh).toBe(false);
    expect(topCreatorsQuerySchema.parse({ fresh: "false" }).fresh).toBe(false);
    expect(
      listNotificationsQuerySchema.parse({
        recipientId: USER_A,
        unreadOnly: "false",
      }).unreadOnly
    ).toBe(false);
    expect(
      listNotificationsQuerySchema.parse({
        recipientId: USER_A,
        unreadOnly: "true",
      }).unreadOnly
    ).toBe(true);
    expect(searchPostsQuerySchema.parse({ q: "mongodb", mode: "authors" })).toEqual({
      q: "mongodb",
      mode: "authors",
      limit: 10,
    });
    expect(listPostsQuerySchema.parse({ hashtag: "#Unjani" }).hashtag).toBe("unjani");
    expect(listPostsQuerySchema.parse({ hashtag: "" }).hashtag).toBeUndefined();
    expect(listPostsQuerySchema.safeParse({ hashtag: "invalid-tag!" }).success).toBe(false);
    expect(searchPostsQuerySchema.parse({ hashtag: "#Unjani" }).hashtag).toBe("unjani");
    expect(searchPostsQuerySchema.parse({ hashtag: "" }).hashtag).toBeUndefined();
    expect(searchPostsQuerySchema.safeParse({ hashtag: "invalid-tag!" }).success).toBe(false);
    expect(seedLabBodySchema.parse({}).preset).toBe("standard");
    expect(benchmarkExplainBodySchema.parse({}).userId).toBeUndefined();
  });
});

describe("CACHE_KEYS builder", () => {
  test("produces deterministic Redis cache keys", () => {
    expect(CACHE_KEYS.trending(24, 5)).toBe("unjanigram:trending:24h:5");
    expect(CACHE_KEYS.homeFeed("65f0c0ffee65f0c0ffee65f0", 10)).toBe(
      "unjanigram:feed:65f0c0ffee65f0c0ffee65f0:10"
    );
    expect(CACHE_KEYS.topCreators(5)).toBe("unjanigram:creators:top:5");
  });
});
