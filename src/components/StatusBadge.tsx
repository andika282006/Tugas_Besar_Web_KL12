import React from "react";

interface StatusBadgeProps {
  status: "pending" | "borrowed" | "returned" | "rejected";
  lateDays?: number;
}

export function StatusBadge({ status, lateDays = 0 }: StatusBadgeProps) {
  if (status === "borrowed" && lateDays > 0) {
    return (
      <span className="inline-flex items-center rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-semibold text-rose-800">
        Terlambat ({lateDays} hari)
      </span>
    );
  }

  const styles: Record<string, string> = {
    pending: "bg-amber-100 text-amber-800",
    borrowed: "bg-blue-100 text-blue-800",
    returned: "bg-emerald-100 text-emerald-800",
    rejected: "bg-slate-200 text-slate-700",
  };

  const labels: Record<string, string> = {
    pending: "Menunggu Verifikasi",
    borrowed: "Sedang Dipinjam",
    returned: "Dikembalikan",
    rejected: "Ditolak",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
        styles[status] || "bg-slate-100 text-slate-700"
      }`}
    >
      {labels[status] || status}
    </span>
  );
}
