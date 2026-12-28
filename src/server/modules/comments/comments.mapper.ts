import type { WithId } from "mongodb";
import type { CommentDoc } from "@/server/db/models";
import type { CommentDto } from "@/shared/types/dtos";
import { toAuthorSnapshotDto } from "../users/users.mapper";

export function toCommentDto(doc: WithId<CommentDoc>): CommentDto {
  return {
    id: doc._id.toHexString(),
    postId: doc.postId.toHexString(),
    authorId: doc.authorId.toHexString(),
    author: toAuthorSnapshotDto(doc.author),
    content: doc.content,
    likesCount: doc.likesCount,
    createdAt: doc.createdAt.toISOString(),
  };
}
