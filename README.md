# UpgradeSepeda (Next.js)

Project ini sudah dikonversi ke Next.js (App Router).

## Jalankan lokal

`ash
npm install
npm run dev
`

Buka http://localhost:3000.

## Struktur

- pp/page.js - halaman utama (quiz/diagnosis)
- pp/admin/page.js - panel admin (Supabase)
- pp/tentang|kontak|pernyataan-affiliate|kebijakan-privasi/page.js - halaman info
- lib/config.js - konfigurasi Supabase & kontak
- public/robots.txt, public/sitemap.xml

## Catatan

- Data rekomendasi/keluhan/tujuan/budget diambil dari Supabase (site_data).
- Admin menyimpan data ke Supabase (butuh login admin sesuai policy Supabase).
