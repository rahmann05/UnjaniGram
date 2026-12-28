import { faker } from "@faker-js/faker";
import { ObjectId } from "mongodb";
import type {
  AuthorSnapshot,
  CommentDoc,
  EmbeddedComment,
  FollowDoc,
  NotificationDoc,
  PostDoc,
  UserDoc,
} from "@/server/db/models";
import { CAMPUS_LOCATIONS } from "@/shared/constants/campus-locations";
import {
  BANNED_HASHTAGS,
  RECENT_COMMENTS_LIMIT,
} from "@/shared/constants/domain.constants";
import { extractNormalizedHashtags } from "@/shared/utils/hashtags";

export type SeedPreset = "standard" | "stress";

interface PresetConfig {
  users: number;
  follows: number;
  cleanPosts: number;
  spamPosts: number;
  comments: number;
  notifications: number;
}

const PRESET_CONFIGS: Record<SeedPreset, PresetConfig> = {
  standard: {
    users: 24,
    follows: 130,
    cleanPosts: 60,
    spamPosts: 5,
    comments: 185,
    notifications: 140,
  },
  stress: {
    users: 60,
    follows: 450,
    cleanPosts: 5185,
    spamPosts: 15,
    comments: 2500,
    notifications: 600,
  },
};

const FACULTIES = [
  "Fakultas Sains dan Informatika",
  "Fakultas Teknik",
  "Fakultas Kedokteran",
  "Fakultas Psikologi",
  "FISIP",
  "Fakultas Ekonomi dan Bisnis",
] as const;

const CURATED_USERS = [
  {
    username: "bem_unjani",
    fullName: "BEM KM Unjani",
    faculty: "Organisasi Mahasiswa",
    bio: "Informasi resmi kegiatan mahasiswa Universitas Jenderal Achmad Yani.",
    isVerified: true,
  },
  {
    username: "hmkm_if_unjani",
    fullName: "HMKM Informatika Unjani",
    faculty: "Fakultas Sains dan Informatika",
    bio: "Himpunan Mahasiswa Keluarga Mahasiswa Informatika FSI Unjani Cimahi.",
    isVerified: true,
  },
  {
    username: "infokampus_unjani",
    fullName: "Info Kampus Unjani",
    faculty: "Komunitas Kampus",
    bio: "Kabar seminar, praktikum, dan jadwal akademik Cimahi & Bandung.",
    isVerified: true,
  },
  {
    username: "rizky_if22",
    fullName: "Rizky Pratama",
    faculty: "Fakultas Sains dan Informatika",
    bio: "Mahasiswa Informatika '22. Suka eksperimen MongoDB & arsitektur web.",
    isVerified: true,
  },
] as const;

const CLEAN_POST_TEMPLATES = [
  "Selesai praktikum index ESR di lab, query home feed makin ngebut!",
  "Diskusi arsitektur NoSQL bareng kelompok sore ini berjalan lancar.",
  "Suasana kampus pagi ini adem banget sebelum masuk kelas basis data.",
  "Berhasil uji transaksi ACID replica set tanpa kebocoran counter.",
  "Tips buat teman-teman: pisahkan riwayat komentar dan simpan 3 terbaru.",
  "Rapat persiapan seminar teknologi kampus minggu depan di GSG.",
  "Cek perbandingan COLLSCAN vs IXSCAN di MongoDB bikin paham pentingnya indeks.",
  "Ngopi santai di kantin setelah presentasi progres tugas besar.",
  "Dokumentasi GeoJSON Point pakai urutan longitude lalu latitude ya.",
  "Belajar aggregation pipeline untuk ranking tagar trending 24 jam.",
] as const;

const WEIGHTED_TAGS = [
  "unjani",
  "unjani",
  "unjani",
  "nosql",
  "nosql",
  "nosql",
  "mongodb",
  "mongodb",
  "informatika",
  "informatika",
  "cimahi",
  "kuliah",
  "praktikum",
  "kampus",
] as const;

const COMMENT_TEMPLATES = [
  "Mantap penjelasannya, sangat membantu buat referensi tugas besar!",
  "Setuju banget, pola subset ini bikin beranda cepat dimuat.",
  "Nanti share hasil benchmark .explain-nya dong di lab.",
  "Keren, terima kasih sudah berbagi catatan praktikumnya!",
  "Ikut diskusi dong, bagian TTL index 30 hari jalan mulus?",
  "Siap hadir kalau ada jadwal kumpul kelompok lagi.",
  "Baru tahu urutan koordinat GeoJSON itu longitude dulu.",
] as const;

const SPAM_POST_TEMPLATES = [
  {
    content: "Promo kilat saldo gratis! Cek tautan ini sekarang juga #spam #promo",
    tags: ["spam", "promo"],
  },
  {
    content: "Daftar situs slot gacor hari ini pasti menang besar #judol #slotilegal",
    tags: ["judol", "slotilegal"],
  },
  {
    content: "Pinjaman instan tanpa syarat dan bonus harian #spam #promo",
    tags: ["spam", "promo"],
  },
  {
    content: "Trik menang mudah taruhan bola malam ini #judol #slotilegal",
    tags: ["judol", "slotilegal"],
  },
  {
    content: "Menangkan hadiah uang tunai cuma klik di sini #spam #judol",
    tags: ["spam", "judol"],
  },
] as const;

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

function toAuthorSnapshot(user: UserDoc & { _id: ObjectId }): AuthorSnapshot {
  return {
    userId: user._id,
    username: user.username,
    fullName: user.fullName,
    avatarUrl: user.avatarUrl,
    isVerified: user.isVerified,
  };
}

function buildUsername(base: string, suffix: number, used: Set<string>): string {
  const clean = base
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 22);
  let candidate = `${clean || "mhs"}_${suffix}`.slice(0, 30);
  if (candidate.length < 3) candidate = `mhs_${suffix}`;
  let counter = suffix;
  while (used.has(candidate)) {
    counter++;
    candidate = `${clean.slice(0, 20) || "mhs"}_${counter}`.slice(0, 30);
  }
  used.add(candidate);
  return candidate;
}

export interface CampusSimulationDataset {
  users: Array<UserDoc & { _id: ObjectId }>;
  follows: Array<FollowDoc & { _id: ObjectId }>;
  posts: Array<PostDoc & { _id: ObjectId }>;
  comments: Array<CommentDoc & { _id: ObjectId }>;
  notifications: Array<NotificationDoc & { _id: ObjectId }>;
  spamPostsCount: number;
  postsLast24hCount: number;
}

export function buildCampusSimulationDataset(options: {
  preset: SeedPreset;
  seedKey: number;
  now?: Date;
}): CampusSimulationDataset {
  faker.seed(options.seedKey);
  const config = PRESET_CONFIGS[options.preset];
  const now = options.now ?? new Date();
  const nowMs = now.getTime();
  const last24hThresholdMs = nowMs - DAY_MS;

  // 1. Users
  const usedUsernames = new Set<string>();
  const users: Array<UserDoc & { _id: ObjectId }> = [];

  for (const presetUser of CURATED_USERS) {
    usedUsernames.add(presetUser.username);
    const createdAt = new Date(
      nowMs - faker.number.int({ min: 30, max: 180 }) * DAY_MS
    );
    users.push({
      _id: new ObjectId(),
      username: presetUser.username,
      fullName: presetUser.fullName,
      email: `${presetUser.username}@unjani.ac.id`,
      bio: presetUser.bio,
      avatarUrl: `https://api.dicebear.com/9.x/initials/svg?seed=${presetUser.username}`,
      faculty: presetUser.faculty,
      isVerified: presetUser.isVerified,
      stats: { followersCount: 0, followingCount: 0, postsCount: 0 },
      createdAt,
      updatedAt: createdAt,
    });
  }

  for (let i = CURATED_USERS.length; i < config.users; i++) {
    const firstName = faker.person.firstName();
    const lastName = faker.person.lastName();
    const username = buildUsername(`${firstName}_${lastName}`, 22 + (i % 5), usedUsernames);
    const createdAt = new Date(
      nowMs - faker.number.int({ min: 15, max: 160 }) * DAY_MS
    );
    users.push({
      _id: new ObjectId(),
      username,
      fullName: `${firstName} ${lastName}`.slice(0, 80),
      email: `${username}@student.unjani.ac.id`.slice(0, 254),
      bio: `Mahasiswa ${faker.helpers.arrayElement(FACULTIES)} Unjani Cimahi.`,
      avatarUrl: `https://api.dicebear.com/9.x/initials/svg?seed=${username}`,
      faculty: faker.helpers.arrayElement(FACULTIES),
      isVerified: false,
      stats: { followersCount: 0, followingCount: 0, postsCount: 0 },
      createdAt,
      updatedAt: createdAt,
    });
  }

  const userById = new Map(users.map((u) => [u._id.toHexString(), u]));
  const snapshotById = new Map(
    users.map((u) => [u._id.toHexString(), toAuthorSnapshot(u)])
  );

  // 2. Power-law follows graph
  const followPairs = new Set<string>();
  const follows: Array<FollowDoc & { _id: ObjectId }> = [];

  const addFollow = (follower: UserDoc & { _id: ObjectId }, target: UserDoc & { _id: ObjectId }) => {
    if (follower._id.equals(target._id)) return false;
    const key = `${follower._id.toHexString()}:${target._id.toHexString()}`;
    if (followPairs.has(key)) return false;
    followPairs.add(key);
    follows.push({
      _id: new ObjectId(),
      followerId: follower._id,
      followingId: target._id,
      createdAt: new Date(
        nowMs - faker.number.int({ min: 1, max: 24 }) * DAY_MS - faker.number.int({ min: 0, max: HOUR_MS })
      ),
    });
    return true;
  };

  // Curated verified creators attract most followers
  for (const creator of users.slice(0, CURATED_USERS.length)) {
    for (const candidate of users) {
      if (follows.length >= config.follows) break;
      if (faker.number.float() < 0.72) {
        addFollow(candidate, creator);
      }
    }
  }

  let guard = 0;
  const maxPossibleFollows = users.length * (users.length - 1);
  const targetFollows = Math.min(config.follows, maxPossibleFollows);
  while (follows.length < targetFollows && guard < targetFollows * 20) {
    guard++;
    const follower = faker.helpers.arrayElement(users);
    const target = faker.helpers.arrayElement(users);
    addFollow(follower, target);
  }

  // 3. Posts (clean + banned #spam/#judol)
  const posts: Array<PostDoc & { _id: ObjectId }> = [];
  const recent24hCountTarget = Math.ceil(config.cleanPosts * 0.6);

  for (let i = 0; i < config.cleanPosts; i++) {
    const author =
      faker.number.float() < 0.35
        ? faker.helpers.arrayElement(users.slice(0, CURATED_USERS.length))
        : faker.helpers.arrayElement(users);
    const isLast24h = i < recent24hCountTarget;
    const createdMs = isLast24h
      ? nowMs - faker.number.int({ min: 15 * 60_000, max: 23 * HOUR_MS })
      : nowMs - faker.number.int({ min: 2 * DAY_MS, max: 14 * DAY_MS });
    const createdAt = new Date(createdMs);

    const tagCount = faker.number.int({ min: 1, max: 3 });
    const pickedTags = Array.from({ length: tagCount }, () =>
      faker.helpers.arrayElement(WEIGHTED_TAGS)
    );
    const baseText = faker.helpers.arrayElement(CLEAN_POST_TEMPLATES);
    const extraSuffix = options.preset === "stress" ? ` [sim-${i + 1}]` : "";
    const content = `${baseText}${extraSuffix} ${pickedTags.map((t) => `#${t}`).join(" ")}`;
    const hashtags = extractNormalizedHashtags(content);

    const hasLocation = faker.number.float() < 0.75;
    const presetLoc = hasLocation
      ? faker.helpers.arrayElement(CAMPUS_LOCATIONS)
      : undefined;

    posts.push({
      _id: new ObjectId(),
      authorId: author._id,
      author: snapshotById.get(author._id.toHexString())!,
      content: content.slice(0, 1000),
      mediaUrls:
        options.preset === "standard" && faker.number.float() < 0.35
          ? [`https://picsum.photos/seed/unjani-${i + 1}/900/600`]
          : [],
      hashtags,
      location: presetLoc
        ? {
            type: "Point",
            coordinates: [...presetLoc.coordinates] as [number, number],
            placeName: presetLoc.placeName,
          }
        : undefined,
      stats: {
        likesCount: faker.number.int({ min: 1, max: 85 }),
        commentsCount: 0,
        sharesCount: faker.number.int({ min: 0, max: 20 }),
      },
      recentComments: [],
      createdAt,
      updatedAt: createdAt,
    });
  }

  for (let i = 0; i < config.spamPosts; i++) {
    const author = faker.helpers.arrayElement(users.slice(CURATED_USERS.length));
    const template = SPAM_POST_TEMPLATES[i % SPAM_POST_TEMPLATES.length];
    const createdAt = new Date(
      nowMs - faker.number.int({ min: 2 * HOUR_MS, max: 5 * DAY_MS })
    );
    const hashtags = extractNormalizedHashtags(template.content, [...template.tags]);

    posts.push({
      _id: new ObjectId(),
      authorId: author._id,
      author: snapshotById.get(author._id.toHexString())!,
      content: template.content,
      mediaUrls: [],
      hashtags,
      stats: {
        likesCount: faker.number.int({ min: 0, max: 3 }),
        commentsCount: 0,
        sharesCount: 0,
      },
      recentComments: [],
      createdAt,
      updatedAt: createdAt,
    });
  }

  // 4. Comments (strictly ordered unique createdAt per post, spam & featured clean posts get >3 comments)
  const comments: Array<CommentDoc & { _id: ObjectId }> = [];
  const commentsByPost = new Map<string, Array<CommentDoc & { _id: ObjectId }>>();

  const addCommentToPost = (post: PostDoc & { _id: ObjectId }, seqIndex: number) => {
    const author = faker.helpers.arrayElement(users);
    const postKey = post._id.toHexString();
    const existing = commentsByPost.get(postKey) ?? [];
    const spanMs = Math.max(10_000, nowMs - post.createdAt.getTime() - 1000);
    const stepMs = Math.max(1, Math.min(60_000, Math.floor(spanMs / 20)));
    const lastMs =
      existing.length > 0
        ? existing[existing.length - 1].createdAt.getTime()
        : post.createdAt.getTime();
    const nextMs = Math.min(nowMs - 500 + seqIndex, lastMs + stepMs);
    const createdAt = new Date(nextMs > lastMs ? nextMs : lastMs + 1);

    const doc: CommentDoc & { _id: ObjectId } = {
      _id: new ObjectId(),
      postId: post._id,
      authorId: author._id,
      author: snapshotById.get(author._id.toHexString())!,
      content: `${faker.helpers.arrayElement(COMMENT_TEMPLATES)} (${seqIndex + 1})`,
      likesCount: faker.number.int({ min: 0, max: 12 }),
      createdAt,
    };

    comments.push(doc);
    existing.push(doc);
    commentsByPost.set(postKey, existing);
  };

  // Guarantee spam posts and first 8 clean posts each have >= 4 comments
  const bannedSet = new Set<string>(BANNED_HASHTAGS);
  const priorityPosts = [
    ...posts.filter((p) => p.hashtags.some((h) => bannedSet.has(h))),
    ...posts.slice(0, 8),
  ];

  for (const post of priorityPosts) {
    const count = faker.number.int({ min: 4, max: 6 });
    for (let i = 0; i < count && comments.length < config.comments; i++) {
      addCommentToPost(post, i);
    }
  }

  let commentSeq = 0;
  while (comments.length < config.comments) {
    const post = faker.helpers.arrayElement(posts);
    addCommentToPost(post, commentSeq++);
  }

  // 5. Notifications (within 0..25 days — safely inside 30-day TTL window)
  const notifications: Array<NotificationDoc & { _id: ObjectId }> = [];
  const pushNotification = (
    recipientId: ObjectId,
    actorId: ObjectId,
    type: NotificationDoc["type"],
    message: string,
    entityId: ObjectId,
    createdAt: Date
  ) => {
    if (notifications.length >= config.notifications) return;
    if (recipientId.equals(actorId)) return;
    const minValidMs = nowMs - 25 * DAY_MS;
    const clampedMs = Math.min(nowMs, Math.max(minValidMs, createdAt.getTime()));
    notifications.push({
      _id: new ObjectId(),
      recipientId,
      actorId,
      actor: snapshotById.get(actorId.toHexString())!,
      type,
      entityId,
      message: message.slice(0, 280),
      isRead: faker.number.float() < 0.4,
      createdAt: new Date(clampedMs),
    });
  };

  for (const follow of follows) {
    const actor = userById.get(follow.followerId.toHexString())!;
    pushNotification(
      follow.followingId,
      follow.followerId,
      "FOLLOW",
      `@${actor.username} mulai mengikuti Anda.`,
      follow.followerId,
      follow.createdAt
    );
  }

  const postById = new Map(posts.map((p) => [p._id.toHexString(), p]));
  for (const comment of comments) {
    const post = postById.get(comment.postId.toHexString());
    if (!post) continue;
    pushNotification(
      post.authorId,
      comment.authorId,
      "COMMENT",
      `@${comment.author.username} mengomentari unggahan Anda.`,
      post._id,
      comment.createdAt
    );
  }

  while (notifications.length < config.notifications) {
    const post = faker.helpers.arrayElement(posts);
    const actor = faker.helpers.arrayElement(users);
    if (actor._id.equals(post.authorId)) continue;
    const type = faker.number.float() < 0.7 ? "LIKE" : "SHARE";
    const verb = type === "LIKE" ? "menyukai" : "membagikan";
    pushNotification(
      post.authorId,
      actor._id,
      type,
      `@${actor.username} ${verb} unggahan Anda.`,
      post._id,
      new Date(nowMs - faker.number.int({ min: 1, max: 20 }) * DAY_MS)
    );
  }

  // 6. Full in-memory reconciliation of user stats, post commentsCount, and top-3 recentComments
  for (const follow of follows) {
    const follower = userById.get(follow.followerId.toHexString());
    const target = userById.get(follow.followingId.toHexString());
    if (follower) follower.stats.followingCount++;
    if (target) target.stats.followersCount++;
  }

  let spamPostsCount = 0;
  let postsLast24hCount = 0;

  for (const post of posts) {
    const author = userById.get(post.authorId.toHexString());
    if (author) author.stats.postsCount++;
    if (post.hashtags.some((tag) => bannedSet.has(tag))) spamPostsCount++;
    if (post.createdAt.getTime() >= last24hThresholdMs) postsLast24hCount++;

    const postComments = commentsByPost.get(post._id.toHexString()) ?? [];
    const sortedDesc = [...postComments].sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
    );
    post.stats.commentsCount = sortedDesc.length;
    post.recentComments = sortedDesc
      .slice(0, RECENT_COMMENTS_LIMIT)
      .map((comment): EmbeddedComment => ({
        commentId: comment._id,
        author: comment.author,
        content: comment.content,
        createdAt: comment.createdAt,
      }));
  }

  return {
    users,
    follows,
    posts,
    comments,
    notifications,
    spamPostsCount,
    postsLast24hCount,
  };
}
