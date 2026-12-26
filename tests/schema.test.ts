import { expect, test } from "vitest";
import { normalizeHashtag, objectIdStringSchema, paginationQuerySchema } from "@/shared/schemas/common.schema";

test("hashtag disamakan bentuknya", () => {
  expect(normalizeHashtag("  ##UNJANI ")).toBe("unjani");
});

test("ObjectId harus 24 karakter hex", () => {
  expect(objectIdStringSchema.safeParse("65f0c0ffee65f0c0ffee65f0").success).toBe(true);
  expect(objectIdStringSchema.safeParse("bukan-id").success).toBe(false);
});

test("halaman dan ukurannya punya nilai bawaan dan batas", () => {
  expect(paginationQuerySchema.parse({})).toEqual({ page: 1, pageSize: 10 });
  expect(paginationQuerySchema.parse({ page: "2", pageSize: "50" })).toEqual({ page: 2, pageSize: 50 });
  expect(paginationQuerySchema.safeParse({ pageSize: "1000" }).success).toBe(false);
});
