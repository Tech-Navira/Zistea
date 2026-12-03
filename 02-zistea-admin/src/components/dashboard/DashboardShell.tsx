"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, CalendarDays, ReceiptText, Users, Bell, ScrollText, Settings2, LogOut, Menu, X, Crown, HardHat, Table2, Wallet, UtensilsCrossed, ShoppingBag } from "lucide-react";
import type { SessionUser } from "@/lib/types";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

const adminNav = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/orders", label: "Live Orders", icon: ShoppingBag },
  { href: "/admin/catalog", label: "Menu Catalog", icon: UtensilsCrossed },
  { href: "/admin/bookings", label: "Reservations", icon: CalendarDays },
  { href: "/admin/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/admin/tables", label: "Tables", icon: Table2 },
  { href: "/admin/payments", label: "Payments", icon: ReceiptText },
  { href: "/admin/refunds", label: "Refunds", icon: Wallet },
  { href: "/admin/customers", label: "Customers", icon: Users },
  { href: "/admin/notifications", label: "Notifications", icon: Bell },
  { href: "/admin/logs", label: "Activity Logs", icon: ScrollText },
  { href: "/admin/settings", label: "Settings", icon: Settings2 },
];

const staffNav = [
  { href: "/staff", label: "Operations", icon: LayoutDashboard },
  { href: "/staff/bookings", label: "Reservations", icon: CalendarDays },
  { href: "/staff/tables", label: "Tables", icon: Table2 },
];

export function DashboardShell({
  user, mode, title, subtitle, children,
}: {
  user: SessionUser;
  mode: "admin" | "staff";
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const nav = mode === "admin" ? adminNav : staffNav;

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.assign(mode === "admin" ? "/admin/login" : "/staff/login");
  }

  return (
    <div className="min-h-screen bg-ink">
      <aside className={`fixed inset-y-0 left-0 z-50 flex w-[260px] flex-col border-r border-white/[0.07] bg-[#0a0a0a] transition-transform duration-300 lg:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex h-20 items-center justify-between border-b border-white/[0.07] px-6">
          <a href={siteUrl} className="font-display text-2xl tracking-[0.2em] text-pearl">ZISTEA</a>
          <button onClick={() => setOpen(false)} className="text-white/50 lg:hidden"><X size={18} /></button>
        </div>
        <div className="px-6 py-5">
          <span className="badge border-gold/30 bg-gold/10 text-gold">
            {mode === "admin" ? <Crown size={11} /> : <HardHat size={11} />} {mode === "admin" ? "Admin Console" : "Staff Console"}
          </span>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 pb-6">
          {nav.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-xs transition ${active ? "bg-gold/10 text-gold" : "text-white/50 hover:bg-white/[0.04] hover:text-white/80"}`}
              >
                <item.icon size={15} /> {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-white/[0.07] p-4">
          <div className="mb-3 flex items-center gap-3 px-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-full border border-gold/30 bg-gold/10 font-display text-sm text-gold">{user.name.charAt(0)}</div>
            <div className="min-w-0">
              <p className="truncate text-xs text-white/80">{user.name}</p>
              <p className="truncate text-[15px] uppercase tracking-wider text-white/35">{user.role}</p>
            </div>
          </div>
          <button onClick={logout} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-xs text-white/45 transition hover:bg-white/[0.04] hover:text-red-300">
            <LogOut size={15} /> Sign out
          </button>
        </div>
      </aside>

      {open && <div onClick={() => setOpen(false)} className="fixed inset-0 z-40 bg-black/70 lg:hidden" />}

      <div className="lg:pl-[260px]">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b border-white/[0.07] bg-ink/90 px-5 backdrop-blur-xl sm:px-8">
          <button onClick={() => setOpen(true)} className="text-white/60 lg:hidden"><Menu size={20} /></button>
          <div className="min-w-0">
            <h1 className="truncate font-display text-2xl text-pearl">{title}</h1>
            <p className="truncate text-[15px] uppercase tracking-[0.16em] text-white/35">{subtitle}</p>
          </div>
          <div className="ml-auto hidden items-center gap-2 text-[15px] uppercase tracking-wider text-white/35 sm:flex">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Live
          </div>
        </header>
        <main className="p-5 sm:p-8">{children}</main>
      </div>
    </div>
  );
}
