Hivent — Platform Ticketing Online Berbasis Rekber (Escrow)

Hivent adalah aplikasi online ticketing B2C yang menghubungkan Event Organizer (EO) dengan peserta acara melalui sistem rekening bersama (escrow). Dana penjualan tiket ditahan secara aman oleh platform dan baru dapat dicairkan oleh EO setelah acara selesai diselenggarakan, memberikan rasa aman bagi pembeli maupun kredibilitas bagi penyelenggara.

Fitur Utama

Modul Event Organizer (MVP — Selesai)

Workspace Studio EO: Dashboard manajemen acara dengan layout responsif, filter status (Semua, Tayang, Draft, Selesai, Dibatalkan), serta pencarian berdasarkan judul atau kota.

3-Step Event Creation Wizard: Pembuatan acara bertahap (Informasi Dasar, Jadwal & Lokasi, Kategori Tiket) lengkap dengan validasi per langkah, transisi slide & fade, dan rich text editor (Quill.js) untuk deskripsi serta syarat & ketentuan.

Detail & Kontrol Acara: Tampilan ringkasan kuota dan estimasi dana rekber, floating option menu untuk mengubah status publikasi secara instan, menyalin tautan publik, dan ticket stub grid untuk setiap kategori tiket.

Upload & Preview Banner: Unggah poster acara rasio 16:9 dengan pratinjau langsung sebelum disimpan ke Supabase Storage.

3-Step Event Edit Wizard: Pembaruan informasi acara beserta sinkronisasi otomatis perubahan kategori, harga, dan kuota tiket dalam satu transaksi database.

Modul Peserta & Pembayaran (Roadmap Berikutnya)

Eksplorasi dan pencarian acara publik berdasarkan kategori & lokasi.

Halaman detail acara publik dan pemilihan kategori tiket.

Alur checkout & pembayaran otomatis terintegrasi Midtrans Snap.

Penerbitan e-ticket dengan QR Code untuk proses check-in di lokasi acara.

Sistem pencairan saldo rekber (payout) untuk EO setelah jadwal selesai acara terlewati.

Tech Stack

Framework: Nuxt 4 (Vue 3 & Nitro Server Engine)

Styling & UI: Tailwind CSS (Palet Warm Stone & Deep Emerald) + Lucide Icons

Rich Text Editor: Quill.js

Database & ORM: MySQL + Drizzle ORM

Object Storage: Supabase Storage (Bucket event-banners)

Payment Gateway: Midtrans Snap (Escrow Flow)

Struktur Direktori

hivent/
├── app/
│ ├── assets/css/ # Konfigurasi stylesheet Tailwind CSS
│ ├── components/ # Komponen reusable (RichTextEditor.vue, dll.)
│ ├── layouts/ # Layout aplikasi (organizer.vue, default.vue)
│ └── pages/
│ └── organizer/
│ └── events/ # Halaman daftar, buat wizard, detail, dan edit acara
├── server/
│ ├── api/
│ │ └── organizer/ # REST API endpoint CRUD acara & upload banner
│ ├── database/ # Skema tabel Drizzle ORM (users, events, ticket_types)
│ └── utils/ # Koneksi database & helper server global
└── shared/
└── constants/ # Konstanta bersama (EVENT_CATEGORIES, tipe data)

Instalasi & Menjalankan Project

1. Clone & Instal Dependensi

git clone <url-repository-anda>
cd hivent
npm install

2. Konfigurasi Environment Variables

Buat file .env di root direktori dan sesuaikan dengan kredensial lokal maupun Supabase Anda:

# Database MySQL

DATABASE_URL="mysql://user:password@localhost:3306/hivent_db"

# Supabase Storage (Untuk Upload Banner Acara)

SUPABASE_URL="https://your-project-id.supabase.co"
SUPABASE_SERVICE_ROLE_KEY="your-supabase-service-role-key"

# Midtrans (Tahap Integrasi Pembayaran)

MIDTRANS_SERVER_KEY="SB-Mid-server-xxxx"
MIDTRANS_CLIENT_KEY="SB-Mid-client-xxxx"
MIDTRANS_IS_PRODUCTION="false"

Catatan Supabase Storage: Pastikan Anda sudah membuat public bucket bernama event-banners di dashboard Supabase Storage agar URL banner dapat diakses secara publik.

3. Migrasi Skema Database

Jalankan perintah migrasi Drizzle untuk membuat tabel users, events, dan ticket_types di MySQL:

npx drizzle-kit push

4. Jalankan Development Server

npm run dev

Aplikasi akan berjalan di http://localhost:3000. Akses dashboard penyelenggara melalui http://localhost:3000/organizer/events.
