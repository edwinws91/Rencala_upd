# Rencala

Aplikasi perencanaan proyek dan timeline (Gantt, Kanban, risiko & isu, kalender) berbasis web, dengan sinkronisasi Supabase dan dukungan PWA.

Dikelola lewat Google AI Studio: https://ai.studio/apps/238a5134-f9ec-4f52-93e2-afbb72cfbd57

## Menjalankan di lokal

Butuh Node.js.

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # hasil di dist/
npm test         # tes asap otomatis
npm run lint     # cek sintaks / TypeScript
```

## Struktur

- `index.html`: kerangka halaman
- `public/00-sanitize.js`: pembersih data masuk (anti-XSS), harus dimuat paling awal
- `public/01-*.js` s.d. `19-*.js`: logika aplikasi, urutan muat penting
- `public/styles.css`: tampilan
- `public/sw.js`: service worker (naikkan `CACHE_NAME` saat file statis berubah)
- `supabase/migrations/`: skrip migrasi database Supabase
- `tests/smoke.test.mjs`: pengujian regresi dasar

## Deploy

Konfigurasi Vercel ada di `vercel.json`.
