import type { ObjectId } from "mongodb";
import type { NotificationType } from "@/shared/types/dtos";

/**
 * MongoDB BSON Persistence Models (Server-only).
 * Jangan diekspor langsung ke Client Components; gunakan Mapper menuju DTO di `src/shared/types/dtos.ts`.
 */

export interface UserStats {
  followersCount: number;
  followingCount: number;
  postsCount: number;
}

export interface UserDoc {
  _id?: ObjectId;
  username: string;
  fullName: string;
  email: string;
  bio: string;
  avatarUrl?: string;
  faculty?: string;
  isVerified: boolean;
  stats: UserStats;
  createdAt: Date;
  updatedAt: Date;
}

export interface AuthorSnapshot {
  userId: ObjectId;
  username: string;
  fullName: string;
  avatarUrl?: string;
  isVerified?: boolean;
}

export interface GeoLocationPoint {
  type: "Point";
  /** Urutan standar MongoDB GeoJSON: [longitude, latitude] */
  coordinates: [number, number];
  placeName: string;
}

export interface EmbeddedComment {
  commentId: ObjectId;
  author: AuthorSnapshot;
  content: string;
  createdAt: Date;
}

export interface PostStats {
  likesCount: number;
  commentsCount: number;
  sharesCount: number;
}

export interface PostDoc {
  _id?: ObjectId;
  authorId: ObjectId;
  author: AuthorSnapshot;
  content: string;
  mediaUrls: string[];
  hashtags: string[];
  location?: GeoLocationPoint;
  stats: PostStats;
  /** Bounded subset pattern: maksimal 3 komentar terbaru (urut createdAt desc) */
  recentComments: EmbeddedComment[];
  createdAt: Date;
  updatedAt: Date;
}

export interface CommentDoc {
  _id?: ObjectId;
  postId: ObjectId;
  authorId: ObjectId;
  author: AuthorSnapshot;
  content: string;
  likesCount: number;
  createdAt: Date;
}

export interface FollowDoc {
  _id?: ObjectId;
  followerId: ObjectId;
  followingId: ObjectId;
  createdAt: Date;
}

export interface NotificationDoc {
  _id?: ObjectId;
  recipientId: ObjectId;
  actorId: ObjectId;
  actor: AuthorSnapshot;
  type: NotificationType;
  entityId?: ObjectId;
  message: string;
  isRead: boolean;
  /** TTL Index: expireAfterSeconds = 2592000 (30 hari) */
  createdAt: Date;
}
