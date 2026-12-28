import type { ObjectId, WithId } from "mongodb";
import type {
  AuthorSnapshot,
  EmbeddedComment,
  PostDoc,
  UserDoc,
} from "@/server/db/models";
import type {
  AuthorSnapshotDto,
  EmbeddedCommentDto,
  PostDto,
  UserDto,
} from "@/shared/types/dtos";

export function toUserDto(doc: WithId<UserDoc>): UserDto {
  return {
    id: doc._id.toHexString(),
    username: doc.username,
    fullName: doc.fullName,
    email: doc.email,
    bio: doc.bio,
    avatarUrl: doc.avatarUrl ?? undefined,
    faculty: doc.faculty ?? undefined,
    isVerified: doc.isVerified,
    stats: {
      followersCount: doc.stats.followersCount,
      followingCount: doc.stats.followingCount,
      postsCount: doc.stats.postsCount,
    },
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

export function toAuthorSnapshot(user: WithId<UserDoc>): AuthorSnapshot {
  return {
    userId: user._id as ObjectId,
    username: user.username,
    fullName: user.fullName,
    avatarUrl: user.avatarUrl ?? undefined,
    isVerified: user.isVerified,
  };
}

export function toAuthorSnapshotDto(snapshot: AuthorSnapshot): AuthorSnapshotDto {
  return {
    userId: snapshot.userId.toHexString(),
    username: snapshot.username,
    fullName: snapshot.fullName,
    avatarUrl: snapshot.avatarUrl ?? undefined,
    isVerified: snapshot.isVerified,
  };
}

export function toEmbeddedCommentDto(
  comment: EmbeddedComment
): EmbeddedCommentDto {
  return {
    commentId: comment.commentId.toHexString(),
    author: toAuthorSnapshotDto(comment.author),
    content: comment.content,
    createdAt: comment.createdAt.toISOString(),
  };
}

export function toPostDto(doc: WithId<PostDoc>): PostDto {
  return {
    id: doc._id.toHexString(),
    authorId: doc.authorId.toHexString(),
    author: toAuthorSnapshotDto(doc.author),
    content: doc.content,
    mediaUrls: [...doc.mediaUrls],
    hashtags: [...doc.hashtags],
    location: doc.location
      ? {
          type: doc.location.type,
          coordinates: [doc.location.coordinates[0], doc.location.coordinates[1]],
          placeName: doc.location.placeName,
        }
      : undefined,
    stats: {
      likesCount: doc.stats.likesCount,
      commentsCount: doc.stats.commentsCount,
      sharesCount: doc.stats.sharesCount,
    },
    recentComments: doc.recentComments.map(toEmbeddedCommentDto),
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}
