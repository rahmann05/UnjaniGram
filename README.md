# UnjaniGram

Tugas besar mata kuliah Basis Data NoSQL: aplikasi media sosial sederhana dengan MongoDB sebagai database utama.

## Status

Tahap pertama sudah selesai, yaitu penyiapan proyek dan rancangan database. Fitur media sosialnya belum dikerjakan.

## Teknologi

- Next.js, React, TypeScript
- MongoDB dengan driver resmi `mongodb`
- Redis untuk cache (opsional)
- Zod, SWR, Tailwind CSS

## Menjalankan aplikasi

Butuh Node.js dan Docker.

```bash
npm install
docker compose up -d
```

Salin `.env.example` menjadi `.env.local`, lalu isi alamat database:

```env
MONGODB_URI=mongodb://127.0.0.1:27018/unjanigram?replicaSet=rs0&directConnection=true
REDIS_ENABLED=false
```

MongoDB dijalankan sebagai replica set karena transaksi antardokumen membutuhkannya. Di Windows tanpa Docker, gunakan `scripts/start-local-rs.ps1`.

```bash
npm run db:check
npm run dev
```

## Pemeriksaan kode

```bash
npm run typecheck
npm run lint
npm run build
```
