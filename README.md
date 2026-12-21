# UnjaniGram — Backend Media Sosial & NoSQL Engineering Lab

Proyek **Tugas Besar Basis Data NoSQL** yang merancang dan membangun backend serta antarmuka eksplorasi media sosial **UnjaniGram** (gabungan konsep X/Twitter dan Instagram) menggunakan **Next.js App Router**, **TypeScript**, dan **Official MongoDB Node.js Driver**.

## Tech Stack

- **Framework**: Next.js (App Router, React 19, TypeScript)
- **Database**: MongoDB (5 collection utama + Replica Set `rs0` untuk Multi-Document ACID Transactions)
- **Database Driver**: Official `mongodb` Node.js Driver (tanpa ODM agar MQL 1:1 sejajar dengan `mongosh`)
- **Validation & Fetching**: `zod`, `swr`
- **Styling & Icons**: Tailwind CSS, `clsx`, `tailwind-merge`, `class-variance-authority`, `lucide-react`
- **CLI Tooling & Testing**: `tsx`, `dotenv`, `@faker-js/faker`, `vitest`

## Arsitektur Berlapis & Modularitas

Proyek ini memisahkan tanggung jawab (*Single Responsibility Principle*) ke dalam 4 zona arsitektur tegas dengan penegakan otomatis via `eslint.config.mjs`:

- `src/shared/` — Konstanta domain, Zod schema, amplop API, & DTO JSON-safe (isomorphic).
- `src/server/{config,db,http,modules}/` — Konfigurasi server, DB infra (`client`, `transaction`, `models`, `collections`), HTTP adapters, dan vertical modules (`*.repository.ts` → `*.mapper.ts` → `*.service.ts`).
- `src/components/` & `src/features/` — UI primitif reusable & modul fitur vertikal per kapabilitas.
- `src/app/` — Delivery shell tipis (Pages dengan `<Suspense>` streaming + Route Handlers tipis).

## Status Saat Ini

Fase 1 (**Setup Project + PRD + Spesifikasi + Rancangan Sistem & Skema NoSQL**) telah selesai. Implementasi modul fitur (`db:init`, `db:seed`, ACID Follow API, 4 Aggregation Pipelines, Benchmark `.explain("executionStats")`, dan UI dual-mode) akan dijalankan pada Fase 2 setelah spesifikasi disetujui.

## Dokumentasi Rancangan Lokal (`spec/` & `docs/` — Gitignored)

Seluruh dokumen panduan rekayasa lengkap disimpan secara lokal dan di-ignore dari Git (`.gitignore`):

- `spec/capability-map.md` — Peta 7 kapabilitas, urutan build DAG, & pembagian tim 3 orang
- `spec/SPEC.md` — Spesifikasi induk V1, struktur target lengkap, batas kerja, dan kriteria sukses
- `docs/PRD.md` — Product Requirements Document aplikasi sosial modern + DB Lab (`FR-01`–`FR-20` & `NFR-01`–`NFR-10`)
- `docs/DATABASE_SCHEMA.md` — Skema 5 collection, kalkulasi BSON 16 MB, `$jsonSchema` lengkap, 12 index ESR + TTL, & MQL
- `docs/SYSTEM_DESIGN.md` — Arsitektur berlapis backend & frontend, C4, *sequence diagrams*, dan ADR-001 s/d ADR-006
- `docs/FRONTEND_UI_DESIGN.md` — Sistem desain UI/UX, token warna & WCAG 2.1 AA, wireframe semua halaman, & spesifikasi komponen
- `docs/API_CONTRACT.md` — Kontrak REST API lengkap beserta payload JSON & katalog error
- `docs/IMPLEMENTATION_PLAN.md` — Tahapan implementasi lengkap (`Tahap 0`–`Tahap 6` / `Task 1`–`Task 10` TDD) & susunan pengumpulan `.zip`
- `tasks/todo.md` — Checklist pelacak progres & *ledger* eksekusi implementasi

## Cara Menjalankan

```powershell
# 1. Periksa koneksi MongoDB & status Redis
npm run db:check

# 2. Uji khusus koneksi Redis Cloud (PING + SET/GET foo -> bar)
npm run redis:check

# 3. Jalankan Next.js development server
npm run dev

# 4. Pemeriksaan tipe, lint, dan build
npm run typecheck
npm run lint
npm run build
```

### Integrasi Redis Sementara (Opsional / Pluggable)

Redis diintegrasikan secara terisolasi di `src/server/cache/` dengan pola *Cache-Aside* dan fallback otomatis ke MongoDB. Atur kredensial **hanya** di `.env.local` (lihat template `.env.example`), dan nonaktifkan kapan saja dengan:

```env
REDIS_ENABLED=false
```

### Mengaktifkan MongoDB Replica Set (`rs0`) untuk ACID Transaction

Multi-document ACID transactions di MongoDB membutuhkan **Replica Set**. Jika port `27017` lokal Anda berjalan sebagai *standalone*, aktifkan Replica Set terpisah pada port `27018`:

```powershell
# Opsi A: Native Windows PowerShell helper
.\scripts\start-local-rs.ps1

# Opsi B: Docker Compose
docker compose up -d
```

Setelah aktif, perbarui `.env.local` agar `MONGODB_URI` mengarah ke:

```env
MONGODB_URI=mongodb://127.0.0.1:27018/unjanigram?replicaSet=rs0&directConnection=true
```
