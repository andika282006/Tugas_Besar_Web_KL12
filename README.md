# Sistem Peminjaman Perpustakaan Kampus

Aplikasi web berbasis **Next.js (App Router)** dan **MySQL** untuk mengelola koleksi buku fisik, kategori, sirkulasi peminjaman & pengembalian, serta perhitungan denda keterlambatan otomatis.

## Fitur Utama

- **Autentikasi & Otorisasi Peran**: Register, login, dan logout menggunakan JWT HTTP-only cookie (`jose` + `bcryptjs`) dengan proteksi rute melalui `src/middleware.ts` untuk peran **Admin/Petugas** dan **Anggota (Mahasiswa/Dosen)**.
- **Katalog Buku & Detail Buku**: Pencarian berdasarkan judul/penulis/penerbit/ISBN, filter kategori, filter stok tersedia, lokasi rak, dan **ulasan/rating buku**.
- **Pengajuan Peminjaman (Anggota)**: Validasi ketersediaan stok otomatis sebelum pengajuan dibuat.
- **Manajemen Buku & Kategori (Admin/Petugas)**: CRUD lengkap untuk data buku dan kategori dengan validasi Zod di sisi klien dan server.
- **Verifikasi Peminjaman & Pengembalian (Admin/Petugas)**: Konfirmasi pengajuan (mengurangi stok tersedia secara transaksional), penolakan, pencatatan pengembalian (menambah stok kembali), dan **perhitungan denda keterlambatan otomatis** berdasarkan selisih hari jatuh tempo (`Rp 2.000/hari`).
- **Riwayat Anggota & Pengingat Jatuh Tempo**: Pemantauan status peminjaman beserta banner pengingat jatuh tempo dan keterlambatan.
- **Ekspor Laporan CSV**: Unduh laporan seluruh transaksi peminjaman dalam format `.csv`.

## Struktur Proyek

```text
├── database/
│   ├── schema.sql          # Struktur tabel MySQL (PRIMARY KEY & FOREIGN KEY)
│   └── seed.sql            # Data awal pengguna demo, kategori, buku, transaksi
├── src/
│   ├── app/
│   │   ├── admin/          # Dashboard Admin, Manajemen Buku & Kategori, Transaksi
│   │   ├── api/            # Route Handlers (auth, books, categories, borrowings, dashboard)
│   │   ├── katalog/        # Katalog buku & detail buku
│   │   ├── login/          # Halaman login
│   │   ├── register/       # Halaman registrasi anggota
│   │   └── riwayat/        # Halaman riwayat peminjaman anggota
│   ├── components/         # Komponen UI (Navbar, StatusBadge)
│   ├── lib/                # Koneksi MySQL (db.ts), auth, jwt, validators, fine
│   └── middleware.ts       # Proteksi rute berbasis peran
└── .env.example            # Contoh konfigurasi environment variables
```

## Cara Menjalankan di Lokal (XAMPP / Laragon)

1. **Nyalakan MySQL** melalui XAMPP Control Panel atau Laragon.
2. **Impor Database**:
   - Buka phpMyAdmin (`http://localhost/phpmyadmin`) atau terminal MySQL.
   - Jalankan `database/schema.sql` untuk membuat database `perpustakaan_kampus` beserta tabel dan relasinya.
   - Jalankan `database/seed.sql` untuk mengisi data awal.
3. **Konfigurasi Environment**:
   - Salin `.env.example` menjadi `.env` dan sesuaikan kredensial MySQL (`DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`).
4. **Instalasi & Jalankan Aplikasi**:
   ```bash
   npm install
   npm run dev
   ```
   Buka `http://localhost:3000`.

## Akun Demo (Kata Sandi: `kampus123`)

- **Admin/Petugas**: `admin@kampus.ac.id`
- **Mahasiswa**: `mahasiswa@kampus.ac.id`
- **Dosen**: `dosen@kampus.ac.id`
