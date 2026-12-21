import type { LucideIcon } from "lucide-react";
import {
  Flame,
  Gauge,
  GitBranch,
  Layers,
  ShieldAlert,
} from "lucide-react";

export interface CollectionBlueprintItem {
  name: string;
  strategy: string;
  pattern: string;
  summary: string;
  indexes: string;
}

export interface CoreCapabilityItem {
  icon: LucideIcon;
  title: string;
  detail: string;
}

export interface DocFileItem {
  path: string;
  desc: string;
}

export interface ArchitectureLayerItem {
  layer: string;
  path: string;
  responsibility: string;
}

export const COLLECTIONS_BLUEPRINT: readonly CollectionBlueprintItem[] = [
  {
    name: "users",
    strategy: "Embedded Stats",
    pattern: "Computed Counter Pattern",
    summary:
      "Profil akun dan statistik terhitung (followersCount, followingCount, postsCount) tanpa array pengikut.",
    indexes: "unique(username), unique(email)",
  },
  {
    name: "posts",
    strategy: "Hybrid (Embed + Ref)",
    pattern: "Subset Pattern (Top 3) + GeoJSON",
    summary:
      "Konten unggahan, lokasi Point [lng, lat], tagar lowercase, snapshot author, dan 3 komentar terbaru.",
    indexes: "{authorId:1, createdAt:-1}, 2dsphere, multikey hashtags, text",
  },
  {
    name: "comments",
    strategy: "Referenced",
    pattern: "Separate Unbounded History",
    summary:
      "Seluruh riwayat komentar terpisah agar ukuran dokumen post tidak membengkak mendekati 16 MB.",
    indexes: "{postId:1, createdAt:-1}",
  },
  {
    name: "follows",
    strategy: "Referenced",
    pattern: "Many-to-Many Join Collection",
    summary:
      "Mencatat siapa mengikuti siapa secara terpisah untuk melindungi akun berjuta pengikut.",
    indexes: "unique({followerId:1, followingId:1}), {followingId:1, createdAt:-1}",
  },
  {
    name: "notifications",
    strategy: "Referenced + TTL",
    pattern: "Expiring Event Log (30 Hari)",
    summary:
      "Riwayat aktivitas pengguna dengan penghapusan otomatis melalui TTL Index setelah 30 hari.",
    indexes: "TTL {createdAt:1} (2592000s), {recipientId:1, isRead:1, createdAt:-1}",
  },
];

export const ARCHITECTURE_LAYERS_SUMMARY: readonly ArchitectureLayerItem[] = [
  {
    layer: "Shared Contracts",
    path: "src/shared/",
    responsibility: "Konstanta domain, Zod schema, & DTO JSON-safe (isomorphic).",
  },
  {
    layer: "DB, Cache & HTTP",
    path: "src/server/{db,cache,http}/",
    responsibility: "MongoClient, ACID transaction, optional Redis cache, & error mapper.",
  },
  {
    layer: "Domain Verticals",
    path: "src/server/modules/*",
    responsibility: "Repository (MQL) → Mapper (DTO) → Service (Use Case/SRP).",
  },
  {
    layer: "Frontend Features",
    path: "src/{components,features}/",
    responsibility: "UI primitif reusable & modul fitur terisolasi per kapabilitas.",
  },
  {
    layer: "Delivery Shell",
    path: "src/app/",
    responsibility: "Route Handlers & Pages tipis dengan <Suspense> streaming.",
  },
];

export const CORE_CAPABILITIES: readonly CoreCapabilityItem[] = [
  {
    icon: GitBranch,
    title: "Multi-Document ACID Follow",
    detail:
      "Insert ke follows, increment counter di users, dan insert notifications dalam satu session.withTransaction() (all-or-nothing).",
  },
  {
    icon: Layers,
    title: "Rolling Top-3 Comments Sync",
    detail:
      "Setiap komentar baru disimpan ke comments dan memperbarui posts.recentComments via $push + $sort + $slice: 3.",
  },
  {
    icon: ShieldAlert,
    title: "Moderasi Massal #spam & #judol",
    detail:
      "Hapus massal unggahan bertagar terlarang beserta seluruh komentar turunannya tanpa menyisakan orphan comments.",
  },
  {
    icon: Flame,
    title: "4 Aggregation Pipelines",
    detail:
      "Top 5 trending tagar 24 jam, Home Feed 10 post, Top 5 kreator interaksi tertinggi, dan pencarian unggahan terbanyak.",
  },
  {
    icon: Gauge,
    title: "Benchmark .explain('executionStats')",
    detail:
      "Perbandingan kecepatan eksekusi dan totalDocsExamined pada Home Feed sebelum (COLLSCAN) dan sesudah Index (IXSCAN).",
  },
];

export const DOC_FILES: readonly DocFileItem[] = [
  { path: "spec/capability-map.md", desc: "Peta 7 modul kapabilitas, DAG build order, & pembagian tim" },
  { path: "spec/SPEC.md", desc: "Spesifikasi induk V1, struktur lengkap, & kriteria sukses" },
  { path: "docs/PRD.md", desc: "PRD aplikasi sosial modern + DB Lab (FR-01..FR-20, NFR-01..NFR-10)" },
  { path: "docs/DATABASE_SCHEMA.md", desc: "Skema 5 collection, bukti BSON 16 MB, $jsonSchema, 12 index, & MQL" },
  { path: "docs/SYSTEM_DESIGN.md", desc: "Arsitektur berlapis backend & frontend (RSC+SWR+Redis), C4, & ADR" },
  { path: "docs/FRONTEND_UI_DESIGN.md", desc: "Design system, token WCAG AA, wireframe semua layar, & UX copy" },
  { path: "docs/API_CONTRACT.md", desc: "Kontrak payload seluruh endpoint REST API & katalog error HTTP" },
  { path: "docs/IMPLEMENTATION_PLAN.md", desc: "Tahapan implementasi Tahap 0..6 (Task 1..10 TDD) & paket .zip" },
  { path: "tasks/todo.md", desc: "Checklist pelacak eksekusi & progress ledger tiap tahapan" },
];
