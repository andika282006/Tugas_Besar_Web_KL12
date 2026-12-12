-- ============================================================================
-- Data Awal (Seed) Sistem Peminjaman Perpustakaan Kampus
-- Kata sandi seluruh akun demo: kampus123
-- ============================================================================

USE `perpustakaan_kampus`;

-- Pengguna Demo (Admin/Petugas, Mahasiswa, Dosen)
INSERT INTO `users` (`name`, `email`, `password_hash`, `role`, `member_type`, `nim_nip`, `phone`) VALUES
  ('Petugas Perpustakaan', 'admin@kampus.ac.id', '$2a$10$3b8DNN20KXpITdtQVmVOJOupCAdr7erR5ok5f2kjjebBduItibUSe', 'admin', 'petugas', 'NIP-19900101', '081234567890'),
  ('Andi Pratama', 'mahasiswa@kampus.ac.id', '$2a$10$3b8DNN20KXpITdtQVmVOJOupCAdr7erR5ok5f2kjjebBduItibUSe', 'member', 'mahasiswa', '20231001', '081298765432'),
  ('Dr. Sari Wulandari', 'dosen@kampus.ac.id', '$2a$10$3b8DNN20KXpITdtQVmVOJOupCAdr7erR5ok5f2kjjebBduItibUSe', 'member', 'dosen', 'NIDN-04120588', '081345678901')
ON DUPLICATE KEY UPDATE `name` = VALUES(`name`), `password_hash` = VALUES(`password_hash`);

-- Kategori Buku
INSERT INTO `categories` (`name`, `slug`, `description`) VALUES
  ('Teknik Informatika', 'teknik-informatika', 'Algoritma, pemrograman, basis data, jaringan komputer, dan rekayasa perangkat lunak.'),
  ('Sistem Informasi', 'sistem-informasi', 'Manajemen proyek TI, analisis proses bisnis, dan tata kelola sistem informasi.'),
  ('Matematika & Statistika', 'matematika-statistika', 'Kalkulus, aljabar linear, probabilitas, dan statistika terapan.'),
  ('Ekonomi & Bisnis', 'ekonomi-bisnis', 'Manajemen keuangan, akuntansi, kewirausahaan, dan ekonomi mikro/makro.'),
  ('Metodologi Penelitian', 'metodologi-penelitian', 'Panduan penulisan karya ilmiah, skripsi, tesis, dan teknik riset.')
ON DUPLICATE KEY UPDATE `description` = VALUES(`description`);

-- Koleksi Buku Kampus
INSERT INTO `books` (`category_id`, `isbn`, `title`, `author`, `publisher`, `publish_year`, `stock_total`, `stock_available`, `shelf_location`, `description`) VALUES
  (1, '978-602-001-101-1', 'Clean Code: Panduan Praktis Kode Berkualitas', 'Robert C. Martin', 'Prentice Hall', 2019, 5, 4, 'Rak A-01', 'Prinsip, pola, dan praktik terbaik menulis kode perangkat lunak yang bersih, mudah dibaca, dan mudah dirawat.'),
  (1, '978-602-001-102-8', 'Struktur Data & Algoritma Modern', 'Rinaldi Munir', 'Informatika Bandung', 2022, 6, 5, 'Rak A-02', 'Pembahasan mendalam tentang array, linked list, tree, graph, sorting, dan analisis kompleksitas algoritma.'),
  (1, '978-602-001-103-5', 'Desain Basis Data Relasional dengan MySQL', 'Budi Raharjo', 'Informatika Bandung', 2023, 4, 4, 'Rak A-03', 'Perancangan ERD, normalisasi, indexing, transaksi ACID, dan optimasi query pada MySQL.'),
  (2, '978-602-002-201-4', 'Analisis & Perancangan Sistem Informasi', 'Jogiyanto HM', 'Andi Offset', 2021, 4, 3, 'Rak B-01', 'Pendekatan terstruktur dan berorientasi objek untuk menganalisis kebutuhan serta merancang sistem informasi.'),
  (3, '978-602-003-301-7', 'Statistika Terapan untuk Riset Mahasiswa', 'Sugiyono', 'Alfabeta', 2022, 5, 5, 'Rak C-01', 'Konsep dasar probabilitas, uji hipotesis, regresi, dan penerapan statistika untuk penelitian akademik.'),
  (4, '978-602-004-401-0', 'Manajemen Strategis & Kewirausahaan Digital', 'Rhenald Kasali', 'Gramedia Pustaka Utama', 2023, 3, 3, 'Rak D-01', 'Strategi inovasi bisnis di era transformasi digital dan studi kasus startup kampus.'),
  (5, '978-602-005-501-3', 'Metodologi Penelitian Kuantitatif & Kualitatif', 'Lexy J. Moleong', 'Remaja Rosdakarya', 2021, 7, 7, 'Rak E-01', 'Referensi utama penyusunan proposal tugas akhir, pengumpulan data, dan validasi temuan penelitian.')
ON DUPLICATE KEY UPDATE `title` = VALUES(`title`);

-- Contoh Transaksi Peminjaman (Termasuk 1 Terlambat untuk Demo Denda Otomatis)
INSERT INTO `borrowings` (`user_id`, `book_id`, `approved_by`, `borrow_date`, `due_date`, `return_date`, `status`, `fine_amount`, `notes`) VALUES
  (2, 1, 1, DATE_SUB(NOW(), INTERVAL 10 DAY), DATE_SUB(CURDATE(), INTERVAL 3 DAY), NULL, 'borrowed', 0, 'Untuk referensi tugas akhir'),
  (2, 2, 1, DATE_SUB(NOW(), INTERVAL 2 DAY), DATE_ADD(CURDATE(), INTERVAL 5 DAY), NULL, 'borrowed', 0, 'Belajar struktur data'),
  (3, 4, NULL, NOW(), DATE_ADD(CURDATE(), INTERVAL 7 DAY), NULL, 'pending', 0, 'Materi kuliah Sistem Informasi');

-- Contoh Ulasan Buku
INSERT INTO `reviews` (`user_id`, `book_id`, `rating`, `comment`) VALUES
  (2, 1, 5, 'Sangat membantu memahami praktik penulisan kode yang rapi dan terstruktur.'),
  (3, 2, 4, 'Penjelasan algoritma mudah diikuti oleh mahasiswa semester awal.')
ON DUPLICATE KEY UPDATE `rating` = VALUES(`rating`);
