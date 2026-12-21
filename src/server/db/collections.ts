import type { Collection, Db } from "mongodb";
import { COLLECTIONS } from "@/shared/constants/domain.constants";
import type {
  CommentDoc,
  FollowDoc,
  NotificationDoc,
  PostDoc,
  UserDoc,
} from "./models";

export interface TypedCollections {
  users: Collection<UserDoc>;
  posts: Collection<PostDoc>;
  comments: Collection<CommentDoc>;
  follows: Collection<FollowDoc>;
  notifications: Collection<NotificationDoc>;
}

export function getCollections(db: Db): TypedCollections {
  return {
    users: db.collection<UserDoc>(COLLECTIONS.USERS),
    posts: db.collection<PostDoc>(COLLECTIONS.POSTS),
    comments: db.collection<CommentDoc>(COLLECTIONS.COMMENTS),
    follows: db.collection<FollowDoc>(COLLECTIONS.FOLLOWS),
    notifications: db.collection<NotificationDoc>(COLLECTIONS.NOTIFICATIONS),
  };
}
