export function getFinePerDay(): number {
  const parsed = Number(process.env.FINE_PER_DAY);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 2000;
}

export function getDefaultBorrowDays(): number {
  const parsed = Number(process.env.DEFAULT_BORROW_DAYS);
  return Number.isFinite(parsed) && parsed >= 1 ? parsed : 7;
}

function toStartOfDayUTC(dateInput: Date | string): number {
  const d = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
}

/**
 * Menghitung selisih hari keterlambatan dari tanggal jatuh tempo.
 * Jika belum melewati tanggal jatuh tempo, mengembalikan 0.
 */
export function calculateLateDays(
  dueDate: Date | string,
  referenceDate: Date | string = new Date()
): number {
  const dueMs = toStartOfDayUTC(dueDate);
  const refMs = toStartOfDayUTC(referenceDate);
  const diffDays = Math.floor((refMs - dueMs) / (1000 * 60 * 60 * 24));
  return Math.max(0, diffDays);
}

/**
 * Menghitung denda keterlambatan otomatis (selisih hari * tarif denda per hari).
 */
export function calculateFine(
  dueDate: Date | string,
  referenceDate: Date | string = new Date(),
  finePerDay: number = getFinePerDay()
): number {
  return calculateLateDays(dueDate, referenceDate) * finePerDay;
}

/**
 * Menghitung sisa hari menuju jatuh tempo (negatif jika sudah lewat).
 */
export function getDaysUntilDue(dueDate: Date | string): number {
  const dueMs = toStartOfDayUTC(dueDate);
  const nowMs = toStartOfDayUTC(new Date());
  return Math.ceil((dueMs - nowMs) / (1000 * 60 * 60 * 24));
}

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDateID(dateInput: Date | string | null | undefined): string {
  if (!dateInput) return "-";
  const d = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (Number.isNaN(d.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(d);
}
