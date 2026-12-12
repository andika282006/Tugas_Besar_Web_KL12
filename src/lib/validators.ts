import { z } from "zod";

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, "Nama lengkap minimal 3 karakter")
    .max(120, "Nama lengkap maksimal 120 karakter"),
  email: z
    .string()
    .trim()
    .email("Format email tidak valid")
    .max(150, "Email maksimal 150 karakter"),
  password: z
    .string()
    .min(6, "Kata sandi minimal 6 karakter")
    .max(100, "Kata sandi maksimal 100 karakter"),
  member_type: z.enum(["mahasiswa", "dosen"], {
    errorMap: () => ({ message: "Pilih status anggota (Mahasiswa atau Dosen)" }),
  }),
  nim_nip: z
    .string()
    .trim()
    .min(5, "NIM/NIP minimal 5 karakter")
    .max(40, "NIM/NIP maksimal 40 karakter"),
  phone: z
    .string()
    .trim()
    .max(30, "Nomor telepon maksimal 30 karakter")
    .optional()
    .or(z.literal("")),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Format email tidak valid"),
  password: z.string().min(1, "Kata sandi wajib diisi"),
});

export const categorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Nama kategori minimal 2 karakter")
    .max(100, "Nama kategori maksimal 100 karakter"),
  description: z
    .string()
    .trim()
    .max(500, "Deskripsi kategori maksimal 500 karakter")
    .optional()
    .or(z.literal("")),
});

export const bookSchema = z.object({
  category_id: z.coerce
    .number({ invalid_type_error: "Kategori wajib dipilih" })
    .int()
    .positive("Kategori wajib dipilih"),
  isbn: z
    .string()
    .trim()
    .max(30, "ISBN maksimal 30 karakter")
    .optional()
    .or(z.literal("")),
  title: z
    .string()
    .trim()
    .min(2, "Judul buku minimal 2 karakter")
    .max(200, "Judul buku maksimal 200 karakter"),
  author: z
    .string()
    .trim()
    .min(2, "Nama penulis minimal 2 karakter")
    .max(150, "Nama penulis maksimal 150 karakter"),
  publisher: z
    .string()
    .trim()
    .min(2, "Nama penerbit minimal 2 karakter")
    .max(150, "Nama penerbit maksimal 150 karakter"),
  publish_year: z.coerce
    .number({ invalid_type_error: "Tahun terbit harus berupa angka" })
    .int("Tahun terbit harus bilangan bulat")
    .min(1900, "Tahun terbit minimal 1900")
    .max(new Date().getFullYear() + 1, "Tahun terbit tidak valid"),
  stock_total: z.coerce
    .number({ invalid_type_error: "Jumlah stok harus berupa angka" })
    .int("Jumlah stok harus bilangan bulat")
    .min(0, "Jumlah stok tidak boleh negatif")
    .max(10000, "Jumlah stok terlalu besar"),
  shelf_location: z
    .string()
    .trim()
    .max(60, "Lokasi rak maksimal 60 karakter")
    .optional()
    .or(z.literal("")),
  description: z
    .string()
    .trim()
    .max(2000, "Deskripsi maksimal 2000 karakter")
    .optional()
    .or(z.literal("")),
  cover_url: z
    .string()
    .trim()
    .max(500, "URL sampul maksimal 500 karakter")
    .optional()
    .or(z.literal("")),
});

export const borrowRequestSchema = z.object({
  book_id: z.coerce
    .number({ invalid_type_error: "ID buku tidak valid" })
    .int()
    .positive("ID buku wajib diisi"),
  duration_days: z.coerce
    .number()
    .int()
    .min(1, "Durasi pinjam minimal 1 hari")
    .max(30, "Durasi pinjam maksimal 30 hari")
    .optional()
    .default(7),
  notes: z
    .string()
    .trim()
    .max(300, "Catatan maksimal 300 karakter")
    .optional()
    .or(z.literal("")),
});

export const borrowActionSchema = z.object({
  action: z.enum(["approve", "reject", "return"], {
    errorMap: () => ({ message: "Aksi transaksi tidak valid" }),
  }),
  notes: z
    .string()
    .trim()
    .max(300, "Catatan maksimal 300 karakter")
    .optional()
    .or(z.literal("")),
});

export const reviewSchema = z.object({
  rating: z.coerce
    .number()
    .int()
    .min(1, "Rating minimal 1 bintang")
    .max(5, "Rating maksimal 5 bintang"),
  comment: z
    .string()
    .trim()
    .max(1000, "Ulasan maksimal 1000 karakter")
    .optional()
    .or(z.literal("")),
});

export function formatZodErrors(error: z.ZodError): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "form";
    if (!fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }
  return fieldErrors;
}
