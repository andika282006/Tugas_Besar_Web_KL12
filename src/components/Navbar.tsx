"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpen,
  LayoutDashboard,
  Library,
  ClipboardList,
  History,
  LogOut,
  LogIn,
  Menu,
  X,
  UserCircle2,
} from "lucide-react";
import type { SessionPayload } from "@/lib/jwt";

interface NavbarProps {
  session: SessionPayload | null;
}

export function Navbar({ session }: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    document.body.classList.toggle("loginViewport", pathname === "/login");
    return () => document.body.classList.remove("loginViewport");
  }, [pathname]);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
      setMobileOpen(false);
    }
  }

  if (pathname === "/login") return null;

  const navLinks = [
    { href: "/katalog", label: "Katalog Buku", icon: BookOpen, show: true },
    {
      href: "/riwayat",
      label: "Riwayat Saya",
      icon: History,
      show: Boolean(session && session.role === "member"),
    },
    {
      href: "/admin",
      label: "Dashboard Admin",
      icon: LayoutDashboard,
      show: Boolean(session && session.role === "admin"),
    },
    {
      href: "/admin/buku",
      label: "Kelola Buku",
      icon: Library,
      show: Boolean(session && session.role === "admin"),
    },
    {
      href: "/admin/transaksi",
      label: "Transaksi",
      icon: ClipboardList,
      show: Boolean(session && session.role === "admin"),
    },
  ].filter((item) => item.show);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex items-center gap-2.5 font-bold text-slate-900"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-700 text-white shadow-sm">
            <BookOpen className="h-5 w-5" />
          </span>
          <span className="text-base sm:text-lg tracking-tight">
            Perpustakaan <span className="text-blue-700">Kampus</span>
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-1">
          {navLinks.map((link) => {
            const Icon = link.icon;
            const active =
              pathname === link.href ||
              (link.href !== "/" &&
                link.href !== "/admin" &&
                pathname.startsWith(link.href));
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "bg-blue-50 text-blue-700"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <Icon className="h-4 w-4" />
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Desktop Auth */}
        <div className="hidden md:flex items-center gap-3">
          {session ? (
            <>
              <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs">
                <UserCircle2 className="h-4 w-4 text-blue-700" />
                <span className="font-semibold text-slate-800 max-w-[140px] truncate">
                  {session.name}
                </span>
                <span className="rounded bg-blue-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-blue-800">
                  {session.role === "admin" ? "Admin" : session.memberType}
                </span>
              </div>
              <button
                onClick={handleLogout}
                disabled={loggingOut}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 transition-colors cursor-pointer disabled:opacity-50"
              >
                <LogOut className="h-4 w-4" />
                Keluar
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                <LogIn className="h-4 w-4" />
                Masuk
              </Link>
              <Link
                href="/register"
                className="inline-flex items-center rounded-lg bg-blue-700 px-3.5 py-2 text-sm font-semibold text-white hover:bg-blue-800 transition-colors"
              >
                Daftar Anggota
              </Link>
            </div>
          )}
        </div>

        {/* Mobile Menu Button */}
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="md:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100"
          aria-label="Toggle Menu"
        >
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-2">
          {navLinks.map((link) => {
            const Icon = link.icon;
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                <Icon className="h-4 w-4 text-blue-700" />
                {link.label}
              </Link>
            );
          })}
          <div className="border-t border-slate-100 pt-2">
            {session ? (
              <div className="space-y-2">
                <div className="px-3 py-1 text-xs text-slate-500">
                  Masuk sebagai{" "}
                  <strong className="text-slate-800">{session.name}</strong> (
                  {session.role === "admin" ? "Admin" : session.memberType})
                </div>
                <button
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-rose-700 hover:bg-rose-50"
                >
                  <LogOut className="h-4 w-4" />
                  Keluar
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-center text-sm font-medium text-slate-700"
                >
                  Masuk
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg bg-blue-700 px-3 py-2 text-center text-sm font-semibold text-white"
                >
                  Daftar Anggota
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
