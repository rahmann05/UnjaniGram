import { MongoServerError, type Db, type ObjectId } from "mongodb";
import { cacheService } from "@/server/cache/cache.service";
import { parseObjectId } from "@/server/db/object-id";
import { withMongoTransaction } from "@/server/db/transaction";
import {
  BadRequestError,
  ConflictError,
  NotFoundError,
} from "@/server/http/errors";
import { CACHE_PREFIX } from "@/shared/constants/domain.constants";
import {
  followActionBodySchema,
  unfollowActionBodySchema,
  type FollowActionBody,
  type UnfollowActionBody,
} from "@/shared/schemas/follows.schema";
import type {
  FollowActionResultDto,
  FollowStatsSnapshotDto,
  UnfollowActionResultDto,
} from "@/shared/types/dtos";
import { notificationsRepository } from "../notifications/notifications.repository";
import { toAuthorSnapshot } from "../users/users.mapper";
import { usersRepository } from "../users/users.repository";
import { followsRepository } from "./follows.repository";

class SimulatedAcidAbortSignal extends Error {
  constructor() {
    super("SIMULATED_ACID_ABORT");
  }
}

export class FollowsService {
  constructor(private readonly targetDb?: Db) {}

  private async readStatsSnapshot(
    followerId: ObjectId,
    followingId: ObjectId
  ): Promise<FollowStatsSnapshotDto> {
    const [follower, target] = await Promise.all([
      usersRepository.findById(followerId, { db: this.targetDb }),
      usersRepository.findById(followingId, { db: this.targetDb }),
    ]);

    if (!follower || !target) {
      throw new NotFoundError(
        "USER_NOT_FOUND",
        !follower
          ? "Akun pengikut tidak ditemukan."
          : "Akun tujuan tidak ditemukan."
      );
    }

    return {
      followerFollowingCount: follower.stats.followingCount,
      targetFollowersCount: target.stats.followersCount,
    };
  }

  async followUser(
    input: Omit<FollowActionBody, "simulateFailure"> & {
      simulateFailure?: boolean;
    }
  ): Promise<FollowActionResultDto> {
    const followerId = parseObjectId(input.followerId);
    const followingId = parseObjectId(input.followingId);
    if (followerId.equals(followingId)) {
      throw new BadRequestError(
        "CANNOT_FOLLOW_SELF",
        "Anda tidak dapat mengikuti akun sendiri."
      );
    }

    const parsed = followActionBodySchema.parse(input);

    const [beforeStats, notificationsCountBefore] = await Promise.all([
      this.readStatsSnapshot(followerId, followingId),
      notificationsRepository.countByRecipient(followingId, {
        db: this.targetDb,
      }),
    ]);

    try {
      const committedFollow = await withMongoTransaction(
        async ({ db, session }) => {
          const now = new Date();
          const follower = await usersRepository.findById(followerId, {
            db,
            session,
          });
          const target = await usersRepository.findById(followingId, {
            db,
            session,
          });

          if (!follower || !target) {
            throw new NotFoundError(
              "USER_NOT_FOUND",
              !follower
                ? "Akun pengikut tidak ditemukan."
                : "Akun tujuan tidak ditemukan."
            );
          }

          const follow = await followsRepository.insertFollow(
            followerId,
            followingId,
            now,
            { db, session }
          );

          await usersRepository.adjustFollowStat(
            followerId,
            "followingCount",
            1,
            now,
            { db, session }
          );
          await usersRepository.adjustFollowStat(
            followingId,
            "followersCount",
            1,
            now,
            { db, session }
          );

          if (parsed.simulateFailure) {
            throw new SimulatedAcidAbortSignal();
          }

          await notificationsRepository.insertNotification(
            {
              recipientId: followingId,
              actorId: followerId,
              actor: toAuthorSnapshot(follower),
              type: "FOLLOW",
              entityId: followerId,
              message: `@${follower.username} mulai mengikuti Anda.`,
              isRead: false,
              createdAt: now,
            },
            { db, session }
          );

          return follow;
        },
        this.targetDb
      );

      const [afterStats, notificationsCountAfter] = await Promise.all([
        this.readStatsSnapshot(followerId, followingId),
        notificationsRepository.countByRecipient(followingId, {
          db: this.targetDb,
        }),
      ]);

      if (!this.targetDb) {
        await Promise.all([
          cacheService.delByPrefix(
            `${CACHE_PREFIX}:feed:${followerId.toHexString()}:`
          ),
          cacheService.delByPrefix(`${CACHE_PREFIX}:creators:`),
        ]);
      }

      return {
        committed: true,
        rolledBack: false,
        follow: {
          id: committedFollow._id.toHexString(),
          followerId: committedFollow.followerId.toHexString(),
          followingId: committedFollow.followingId.toHexString(),
          createdAt: committedFollow.createdAt.toISOString(),
        },
        beforeStats,
        afterStats,
        followExistsInDb: true,
        notificationsCountBefore,
        notificationsCountAfter,
      };
    } catch (error) {
      if (error instanceof SimulatedAcidAbortSignal) {
        const [afterStats, followExistsInDb, notificationsCountAfter] =
          await Promise.all([
            this.readStatsSnapshot(followerId, followingId),
            followsRepository.existsPair(followerId, followingId, {
              db: this.targetDb,
            }),
            notificationsRepository.countByRecipient(followingId, {
              db: this.targetDb,
            }),
          ]);

        throw new ConflictError(
          "SIMULATED_ACID_ABORT",
          "Kegagalan disimulasikan sebelum pembuatan notifikasi — seluruh perubahan pada follows & users di-rollback otomatis.",
          {
            committed: false,
            rolledBack: true,
            beforeStats,
            afterStats,
            followExistsInDb,
            notificationsCountBefore,
            notificationsCountAfter,
          } satisfies FollowActionResultDto
        );
      }

      if (error instanceof MongoServerError && error.code === 11000) {
        throw new ConflictError(
          "ALREADY_FOLLOWING",
          "Anda sudah mengikuti akun ini."
        );
      }

      throw error;
    }
  }

  async unfollowUser(
    input: UnfollowActionBody
  ): Promise<UnfollowActionResultDto> {
    const followerId = parseObjectId(input.followerId);
    const followingId = parseObjectId(input.followingId);
    if (followerId.equals(followingId)) {
      throw new BadRequestError(
        "CANNOT_FOLLOW_SELF",
        "Anda tidak dapat berhenti mengikuti akun sendiri."
      );
    }

    unfollowActionBodySchema.parse(input);
    const beforeStats = await this.readStatsSnapshot(followerId, followingId);

    await withMongoTransaction(async ({ db, session }) => {
      const now = new Date();
      const deletedCount = await followsRepository.deleteFollow(
        followerId,
        followingId,
        { db, session }
      );

      if (deletedCount === 0) {
        throw new NotFoundError(
          "FOLLOW_NOT_FOUND",
          "Relasi follow tidak ditemukan."
        );
      }

      await usersRepository.adjustFollowStat(
        followerId,
        "followingCount",
        -1,
        now,
        { db, session }
      );
      await usersRepository.adjustFollowStat(
        followingId,
        "followersCount",
        -1,
        now,
        { db, session }
      );
    }, this.targetDb);

    const afterStats = await this.readStatsSnapshot(followerId, followingId);

    if (!this.targetDb) {
      await Promise.all([
        cacheService.delByPrefix(
          `${CACHE_PREFIX}:feed:${followerId.toHexString()}:`
        ),
        cacheService.delByPrefix(`${CACHE_PREFIX}:creators:`),
      ]);
    }

    return {
      unfollowed: true,
      beforeStats,
      afterStats,
    };
  }

  async isFollowing(followerId: string, followingId: string): Promise<boolean> {
    return followsRepository.existsPair(
      parseObjectId(followerId),
      parseObjectId(followingId),
      { db: this.targetDb }
    );
  }
}

export const followsService = new FollowsService();
