import { MongoServerError, type Db } from "mongodb";
import { isObjectIdHex, parseObjectId } from "@/server/db/object-id";
import { ConflictError, NotFoundError } from "@/server/http/errors";
import {
  createUserBodySchema,
  type CreateUserBody,
  type ListUsersQuery,
} from "@/shared/schemas/users.schema";
import type { PaginationMeta } from "@/shared/types/api.types";
import type {
  UserDto,
  UserProfileDetailDto,
  UserWithFollowStateDto,
} from "@/shared/types/dtos";
import { followsRepository } from "../follows/follows.repository";
import { toPostDto, toUserDto } from "./users.mapper";
import { usersRepository, type UsersRepository } from "./users.repository";

export class UsersService {
  constructor(
    private readonly repository: UsersRepository = usersRepository,
    private readonly targetDb?: Db
  ) {}

  async listUsers(
    query: ListUsersQuery
  ): Promise<{ items: UserWithFollowStateDto[]; meta: PaginationMeta }> {
    const { items, totalItems } = await this.repository.listPaginated(
      { page: query.page, pageSize: query.pageSize, search: query.search },
      { db: this.targetDb }
    );

    const followedSet =
      query.viewerId && items.length > 0
        ? await followsRepository.findFollowedTargetIds(
            parseObjectId(query.viewerId),
            items.map((item) => item._id),
            { db: this.targetDb }
          )
        : new Set<string>();

    return {
      items: items.map((user) => ({
        ...toUserDto(user),
        isFollowedByViewer: followedSet.has(user._id.toHexString()),
      })),
      meta: {
        page: query.page,
        pageSize: query.pageSize,
        totalItems,
        totalPages: Math.max(1, Math.ceil(totalItems / query.pageSize)),
      },
    };
  }

  async getUserById(id: string): Promise<UserDto> {
    const userId = parseObjectId(id);
    const user = await this.repository.findById(userId, { db: this.targetDb });
    if (!user) {
      throw new NotFoundError("USER_NOT_FOUND", "Akun pengguna tidak ditemukan.");
    }
    return toUserDto(user);
  }

  async getUserProfile(
    usernameOrId: string,
    viewerId?: string
  ): Promise<UserProfileDetailDto> {
    const trimmed = usernameOrId.trim();
    const user = isObjectIdHex(trimmed)
      ? await this.repository.findById(parseObjectId(trimmed), { db: this.targetDb })
      : await this.repository.findByUsername(trimmed, { db: this.targetDb });

    if (!user) {
      throw new NotFoundError("USER_NOT_FOUND", "Akun pengguna tidak ditemukan.");
    }

    let isFollowedByViewer = false;
    if (viewerId) {
      const viewerOid = parseObjectId(viewerId);
      if (!viewerOid.equals(user._id)) {
        isFollowedByViewer = await followsRepository.existsPair(
          viewerOid,
          user._id,
          { db: this.targetDb }
        );
      }
    }

    const recentPosts = await this.repository.findRecentPostsByAuthor(
      user._id,
      10,
      { db: this.targetDb }
    );

    return {
      user: toUserDto(user),
      isFollowedByViewer,
      recentPosts: recentPosts.map(toPostDto),
    };
  }

  async createUser(input: Partial<CreateUserBody> & Record<string, unknown>): Promise<UserDto> {
    const parsed = createUserBodySchema.parse(input);
    const now = new Date();

    try {
      const inserted = await this.repository.insertUser(
        {
          username: parsed.username,
          fullName: parsed.fullName,
          email: parsed.email,
          bio: parsed.bio,
          avatarUrl: parsed.avatarUrl,
          faculty: parsed.faculty,
          isVerified: parsed.isVerified,
          stats: { followersCount: 0, followingCount: 0, postsCount: 0 },
          createdAt: now,
          updatedAt: now,
        },
        { db: this.targetDb }
      );
      return toUserDto(inserted);
    } catch (error) {
      if (error instanceof MongoServerError && error.code === 11000) {
        throw new ConflictError(
          "DUPLICATE_RESOURCE",
          "Username atau email sudah terdaftar.",
          error.keyPattern
        );
      }
      throw error;
    }
  }

  async listPersonaOptions(
    preferredUserId?: string | null
  ): Promise<{ activeUser: UserDto | null; personas: UserDto[] }> {
    const docs = await this.repository.listAllPersonas({ db: this.targetDb });
    const personas = docs.map(toUserDto);
    if (personas.length === 0) {
      return { activeUser: null, personas: [] };
    }

    let matched = preferredUserId
      ? personas.find((person) => person.id === preferredUserId)
      : undefined;

    if (!matched && preferredUserId && isObjectIdHex(preferredUserId)) {
      const extraDoc = await this.repository.findById(
        parseObjectId(preferredUserId),
        { db: this.targetDb }
      );
      if (extraDoc) {
        matched = toUserDto(extraDoc);
        personas.unshift(matched);
      }
    }

    return {
      activeUser: matched ?? personas[0] ?? null,
      personas,
    };
  }
}

export const usersService = new UsersService();
