# UnjaniGram

Tugas besar mata kuliah Basis Data NoSQL: aplikasi media sosial kampus dengan MongoDB sebagai database utama.

## Status

- Selesai: skema 5 collection (`$jsonSchema` + 12 index, TTL notifikasi 30 hari), data simulasi, transaksi ACID follow/unfollow, komentar top-3, moderasi `#spam`/`#judol`, 4 aggregation pipeline, benchmark `.explain("executionStats")`, dan cache Redis opsional. Seluruhnya tersedia lewat REST API di `/api/*`.
- Menyusul: tampilan media sosial (beranda, jelajah, profil, notifikasi) dan konsol `/lab`.

## Teknologi

- Next.js, React, TypeScript
- MongoDB dengan driver resmi `mongodb` (Replica Set `rs0`)
- Redis untuk cache (opsional, mati otomatis ke MongoDB jika tidak aktif)
- Zod, SWR, Tailwind CSS

## Menjalankan aplikasi

Butuh Node.js dan MongoDB (atau Docker).

```bash
npm install
```

Nyalakan MongoDB Replica Set `rs0` di port 27018 (transaksi ACID membutuhkannya):

```powershell
.\scripts\start-local-rs.ps1     # Windows tanpa Docker
docker compose up -d             # atau dengan Docker
```

Redis lokal (opsional):

```powershell
.\scripts\start-local-redis.ps1
```

Salin `.env.example` menjadi `.env.local`, lalu isi:

```env
MONGODB_URI=mongodb://127.0.0.1:27018/unjanigram?replicaSet=rs0&directConnection=true
MONGODB_DB_NAME=unjanigram
REDIS_ENABLED=true
REDIS_HOST=127.0.0.1
REDIS_PORT=6379
```

Atur `REDIS_ENABLED=false` jika tidak memakai Redis.

```bash
npm run db:check       # cek MongoDB dan Redis
npm run db:init        # buat collection, validator, dan 12 index
npm run db:seed        # isi data simulasi (db:seed:stress untuk 5.000+ post)
npm run db:benchmark   # bandingkan COLLSCAN vs IXSCAN
npm run dev
```

## Pemeriksaan kode

```bash
npm run typecheck
npm run lint
npm run build
```

Dokumen rancangan (`docs/`, `spec/`) dan berkas pengujian (`tests/`) hanya disimpan lokal dan tidak dikirim ke GitHub.
