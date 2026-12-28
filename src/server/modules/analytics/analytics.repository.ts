import type { Db, Document, ObjectId, WithId } from "mongodb";
import { getDb } from "@/server/db/client";
import { getCollections } from "@/server/db/collections";
import type { PostDoc, UserDoc } from "@/server/db/models";
import {
  BANNED_HASHTAGS,
  ENGAGEMENT_WEIGHTS,
} from "@/shared/constants/domain.constants";
import {
  HASHTAG_ITEM_REGEX,
  normalizeHashtag,
} from "@/shared/schemas/common.schema";
import { escapeMongoRegex } from "@/shared/utils/hashtags";

export interface RawTrendingRow {
  hashtag: string;
  count: number;
  totalLikes: number;
  totalComments: number;
  latestUsedAt: Date;
}

export interface RawTopCreatorRow {
  authorId: ObjectId;
  creator: WithId<
    Pick<
      UserDoc,
      "username" | "fullName" | "avatarUrl" | "faculty" | "isVerified" | "stats"
    >
  >;
  totalPosts: number;
  totalLikes: number;
  totalComments: number;
  totalShares: number;
  engagementScore: number;
}

export interface RawPopularPostRow extends WithId<PostDoc> {
  totalEngagement: number;
}

export interface RawTopVolumeAuthorRow {
  authorId: ObjectId;
  username: string;
  fullName: string;
  avatarUrl?: string | null;
  faculty?: string | null;
  isVerified: boolean;
  postsCount: number;
  totalInteractions: number;
  latestPostAt: Date;
}

function buildSearchMatchStage(q?: string, hashtag?: string): Document | null {
  const conditions: Document[] = [];
  if (q && q.trim().length > 0) {
    const escaped = escapeMongoRegex(q.trim());
    const normalizedTag = normalizeHashtag(q);
    const orBranches: Document[] = [
      { content: { $regex: escaped, $options: "i" } },
      { "location.placeName": { $regex: escaped, $options: "i" } },
    ];
    if (HASHTAG_ITEM_REGEX.test(normalizedTag)) {
      orBranches.push({ hashtags: normalizedTag });
    }
    conditions.push({ $or: orBranches });
  }
  if (hashtag) {
    conditions.push({ hashtags: hashtag });
  }

  if (conditions.length === 0) return null;
  if (conditions.length === 1) return conditions[0];
  return { $and: conditions };
}

export class AnalyticsRepository {
  private async resolveDb(db?: Db): Promise<Db> {
    return db ?? (await getDb());
  }

  async aggregateTrendingHashtags(
    params: { since: Date; limit: number },
    options: { db?: Db } = {}
  ): Promise<RawTrendingRow[]> {
    const { posts } = getCollections(await this.resolveDb(options.db));
    return posts
      .aggregate<RawTrendingRow>([
        {
          $match: {
            createdAt: { $gte: params.since },
            hashtags: { $exists: true, $ne: [] },
          },
        },
        { $unwind: "$hashtags" },
        { $match: { hashtags: { $nin: [...BANNED_HASHTAGS] } } },
        {
          $group: {
            _id: "$hashtags",
            count: { $sum: 1 },
            totalLikes: { $sum: "$stats.likesCount" },
            totalComments: { $sum: "$stats.commentsCount" },
            latestUsedAt: { $max: "$createdAt" },
          },
        },
        { $sort: { count: -1, totalLikes: -1, latestUsedAt: -1, _id: 1 } },
        { $limit: params.limit },
        {
          $project: {
            _id: 0,
            hashtag: "$_id",
            count: 1,
            totalLikes: 1,
            totalComments: 1,
            latestUsedAt: 1,
          },
        },
      ])
      .toArray();
  }

  async aggregateHomeFeed(
    params: { followerId: ObjectId; limit: number },
    options: { db?: Db } = {}
  ): Promise<{ items: WithId<PostDoc>[]; followingCount: number }> {
    const db = await this.resolveDb(options.db);
    const { follows, posts } = getCollections(db);

    const followDocs = await follows
      .find(
        { followerId: params.followerId },
        { projection: { _id: 0, followingId: 1 } }
      )
      .toArray();

    if (followDocs.length === 0) {
      return { items: [], followingCount: 0 };
    }

    const followingIds = followDocs.map((doc) => doc.followingId);
    const items = await posts
      .aggregate<WithId<PostDoc>>([
        { $match: { authorId: { $in: followingIds } } },
        { $sort: { createdAt: -1 } },
        { $limit: params.limit },
      ])
      .toArray();

    return { items, followingCount: followingIds.length };
  }

  async aggregateTopCreators(
    params: { limit: number },
    options: { db?: Db } = {}
  ): Promise<RawTopCreatorRow[]> {
    const { posts } = getCollections(await this.resolveDb(options.db));
    return posts
      .aggregate<RawTopCreatorRow>([
        {
          $group: {
            _id: "$authorId",
            totalPosts: { $sum: 1 },
            totalLikes: { $sum: "$stats.likesCount" },
            totalComments: { $sum: "$stats.commentsCount" },
            totalShares: { $sum: "$stats.sharesCount" },
            engagementScore: {
              $sum: {
                $add: [
                  { $multiply: ["$stats.likesCount", ENGAGEMENT_WEIGHTS.LIKE] },
                  {
                    $multiply: [
                      "$stats.commentsCount",
                      ENGAGEMENT_WEIGHTS.COMMENT,
                    ],
                  },
                  {
                    $multiply: ["$stats.sharesCount", ENGAGEMENT_WEIGHTS.SHARE],
                  },
                ],
              },
            },
          },
        },
        { $sort: { engagementScore: -1, totalComments: -1, totalLikes: -1 } },
        { $limit: params.limit },
        {
          $lookup: {
            from: "users",
            localField: "_id",
            foreignField: "_id",
            pipeline: [
              {
                $project: {
                  username: 1,
                  fullName: 1,
                  avatarUrl: 1,
                  faculty: 1,
                  isVerified: 1,
                  stats: 1,
                },
              },
            ],
            as: "creator",
          },
        },
        { $unwind: "$creator" },
        {
          $project: {
            _id: 0,
            authorId: "$_id",
            creator: 1,
            totalPosts: 1,
            totalLikes: 1,
            totalComments: 1,
            totalShares: 1,
            engagementScore: 1,
          },
        },
      ])
      .toArray();
  }

  async aggregatePopularPosts(
    params: { q?: string; hashtag?: string; limit: number },
    options: { db?: Db } = {}
  ): Promise<RawPopularPostRow[]> {
    const { posts } = getCollections(await this.resolveDb(options.db));
    const matchStage = buildSearchMatchStage(params.q, params.hashtag);
    const pipeline: Document[] = [];
    if (matchStage) {
      pipeline.push({ $match: matchStage });
    }

    pipeline.push(
      {
        $addFields: {
          totalEngagement: {
            $add: [
              "$stats.likesCount",
              "$stats.commentsCount",
              "$stats.sharesCount",
            ],
          },
        },
      },
      {
        $sort: { totalEngagement: -1, "stats.commentsCount": -1, createdAt: -1 },
      },
      { $limit: params.limit }
    );

    return posts.aggregate<RawPopularPostRow>(pipeline).toArray();
  }

  async aggregateTopVolumeAuthors(
    params: { q?: string; hashtag?: string; limit: number },
    options: { db?: Db } = {}
  ): Promise<RawTopVolumeAuthorRow[]> {
    const { posts } = getCollections(await this.resolveDb(options.db));
    const matchStage = buildSearchMatchStage(params.q, params.hashtag);
    const pipeline: Document[] = [];
    if (matchStage) {
      pipeline.push({ $match: matchStage });
    }

    pipeline.push(
      {
        $group: {
          _id: "$authorId",
          postsCount: { $sum: 1 },
          totalInteractions: {
            $sum: {
              $add: [
                "$stats.likesCount",
                "$stats.commentsCount",
                "$stats.sharesCount",
              ],
            },
          },
          latestPostAt: { $max: "$createdAt" },
        },
      },
      { $sort: { postsCount: -1, totalInteractions: -1, latestPostAt: -1 } },
      { $limit: params.limit },
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          pipeline: [
            {
              $project: {
                username: 1,
                fullName: 1,
                avatarUrl: 1,
                faculty: 1,
                isVerified: 1,
              },
            },
          ],
          as: "author",
        },
      },
      { $unwind: "$author" },
      {
        $project: {
          _id: 0,
          authorId: "$_id",
          username: "$author.username",
          fullName: "$author.fullName",
          avatarUrl: "$author.avatarUrl",
          faculty: "$author.faculty",
          isVerified: "$author.isVerified",
          postsCount: 1,
          totalInteractions: 1,
          latestPostAt: 1,
        },
      }
    );

    return posts.aggregate<RawTopVolumeAuthorRow>(pipeline).toArray();
  }
}

export const analyticsRepository = new AnalyticsRepository();
