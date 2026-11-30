"use client";

import { useEffect, useState } from "react";
import { formatINR, businessDate, formatDisplayTime, formatDisplayDate } from "@/lib/time";
import type { PublicReservation, SessionUser } from "@/lib/types";
import { DashboardShell } from "./DashboardShell";
import { BookingTable, InstantBooking, Loading, StatusBadge, patchReservation, useAdminData } from "./AdminViews";
import { CheckCircle2, ClipboardCheck, Plus, Table2, Wallet } from "lucide-react";

export function StaffConsole({ user, section }: { user: SessionUser; section: "overview" | "bookings" | "tables" }) {
  const title = section === "overview" ? "Operations" : section === "bookings" ? "Reservations" : "Tables";
  const subtitle = section === "overview" ? "Today at ZISTEA" : section === "bookings" ? "All reservations" : "Live table status";
  return (
    <DashboardShell user={user} mode="staff" title={title} subtitle={subtitle}>
      {section === "overview" ? <StaffOverview /> : section === "bookings" ? <StaffBookings /> : <StaffTables />}
    </DashboardShell>
  );
}

function StaffOverview() {
  const bookings = useAdminData<PublicReservation[]>("reservations", 15000);
  const stats = useAdminData<{ todayBookings: number; occupiedNow: number; pendingPayments: number; activeTables: number }>("stats", 15000);
  const [creating, setCreating] = useState(false);
  const [notice, setNotice] = useState("");
  const today = businessDate();
  const todays = (bookings.data ?? []).filter((b) => b.date === today).sort((a, b) => a.arrival_time.localeCompare(b.arrival_time));

  async function quickStatus(booking: PublicReservation, status: "arrived" | "occupied" | "completed") {
    try { await patchReservation(booking.id, { action: "status", status }); bookings.refresh(); stats.refresh(); }
    catch (err) { setNotice(err instanceof Error ? err.message : "Update failed."); }
  }

  return (
    <div className="space-y-8">
      {notice && <p className="rounded-lg border border-red-500/30 bg-red-500/[0.06] px-4 py-3 text-xs text-red-200">{notice}</p>}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat icon={ClipboardCheck} label="Today's bookings" value={stats.data?.todayBookings ?? "—"} />
        <Stat icon={Table2} label="Tables occupied" value={`${stats.data?.occupiedNow ?? "—"}/${stats.data?.activeTables ?? "—"}`} />
        <Stat icon={Wallet} label="Pending payments" value={stats.data?.pendingPayments ?? "—"} />
        <Stat icon={CheckCircle2} label="Completed today" value={todays.filter((b) => b.status === "completed").length} />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button onClick={() => setCreating(true)} className="gold-button"><Plus size={14} /> Instant booking</button>
        <AvailabilityChecker />
      </div>

      <div className="dash-card">
        <h2 className="font-display text-2xl text-[#f7f1e2]">Today&apos;s arrivals</h2>
        <p className="mt-1 text-xs text-white/35">{formatDisplayDate(today)} · {todays.length} reservations</p>
        {bookings.loading ? <Loading /> : (
          <div className="mt-5 space-y-3">
            {todays.map((booking) => (
              <div key={booking.id} className="flex flex-wrap items-center gap-4 rounded-xl border border-white/[0.07] p-4">
                <div className="min-w-[130px] flex-1">
                  <p className="font-mono text-xs text-gold">{booking.booking_ref}</p>
                  <p className="mt-1 text-sm text-white/80">{booking.customer_name} · {booking.table_label}</p>
                  <p className="text-[11px] text-white/35">{formatDisplayTime(booking.arrival_time)} – {formatDisplayTime(booking.exit_time)} · {formatINR(booking.advance_amount)}</p>
                </div>
                <StatusBadge status={booking.status} />
                <div className="flex flex-wrap gap-2">
                  {(["arrived", "occupied", "completed"] as const).map((status) => (
                    <button key={status} disabled={booking.status === status || ["cancelled", "no_show"].includes(booking.status)} onClick={() => quickStatus(booking, status)} className="rounded-lg border border-white/10 px-3 py-1.5 text-[10px] uppercase tracking-wider text-white/55 transition hover:border-gold/50 hover:text-gold disabled:opacity-25">
                      {status}
                    </button>
                  ))}
                </div>
              </div>
            ))}
            {todays.length === 0 && <p className="py-8 text-center text-sm text-white/30">No reservations for today.</p>}
          </div>
        )}
      </div>
      {creating && <InstantBooking onClose={() => setCreating(false)} onCreated={() => { bookings.refresh(); stats.refresh(); setCreating(false); }} />}
    </div>
  );
}

function StaffBookings() {
  const { data, loading, error, refresh } = useAdminData<PublicReservation[]>("reservations", 15000);
  const [search, setSearch] = useState("");
  const [creating, setCreating] = useState(false);
  const filtered = (data ?? []).filter((b) => [b.booking_ref, b.customer_name, b.customer_mobile].some((v) => v.toLowerCase().includes(search.toLowerCase())));
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-3">
        <input className="dash-input max-w-md" placeholder="Search bookings" value={search} onChange={(e) => setSearch(e.target.value)} />
        <button onClick={() => setCreating(true)} className="gold-button !px-5 !py-2 !text-[10px]"><Plus size={13} /> Instant booking</button>
      </div>
      <div className="dash-card">
        {loading ? <Loading /> : error ? <p className="text-sm text-red-300">{error}</p> : <BookingTable bookings={filtered} refresh={refresh} />}
      </div>
      {creating && <InstantBooking onClose={() => setCreating(false)} onCreated={() => { refresh(); setCreating(false); }} />}
    </div>
  );
}

function StaffTables() {
  const { data, loading } = useAdminData<PublicReservation[]>("reservations", 15000);
  const today = businessDate();
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {[1, 2, 3, 4, 5].map((n) => {
        const bookings = (data ?? []).filter((b) => b.date === today && b.table_id === `table-${n}` && !["cancelled", "no_show"].includes(b.status));
        const occupied = bookings.some((b) => b.status === "occupied");
        return (
          <div key={n} className="dash-card">
            <div className="flex justify-between"><h3 className="font-display text-2xl text-[#f7f1e2]">Table {n}</h3><StatusBadge status={occupied ? "occupied" : bookings.length ? "confirmed" : "available"} /></div>
            <div className="mt-5 space-y-2">
              {bookings.length === 0 && <p className="text-xs text-white/30">No bookings today.</p>}
              {bookings.map((b) => <div key={b.id} className="rounded-lg border border-white/[0.07] p-3 text-xs"><p className="font-mono text-gold">{b.booking_ref}</p><p className="mt-1 text-white/55">{formatDisplayTime(b.arrival_time)} – {formatDisplayTime(b.exit_time)}</p></div>)}
            </div>
          </div>
        );
      })}
      {loading && <Loading />}
    </div>
  );
}

function AvailabilityChecker() {
  const [date, setDate] = useState(businessDate());
  const [time, setTime] = useState("19:00");
  const [duration, setDuration] = useState(90);
  const [result, setResult] = useState<string>("");
  async function check() {
    const r = await fetch("/api/availability", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ date, arrivalTime: time, durationMin: duration, online: false }) });
    const j = await r.json();
    setResult(j.ok ? `${j.data.tables.filter((t: { available: boolean }) => t.available).map((t: { label: string }) => t.label).join(", ") || "No tables"} available · exit ${j.data.exitTime}` : j.error);
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      <input type="date" className="dash-input w-auto" value={date} onChange={(e) => setDate(e.target.value)} />
      <input type="time" className="dash-input w-auto" value={time} onChange={(e) => setTime(e.target.value)} />
      <select className="dash-input w-auto" value={duration} onChange={(e) => setDuration(Number(e.target.value))}>{[90, 120, 150, 180].map((d) => <option key={d}>{d}</option>)}</select>
      <button onClick={check} className="ghost-button !px-4 !py-2 !text-[10px]">Check availability</button>
      {result && <span className="text-[11px] text-gold">{result}</span>}
    </div>
  );
}

function Stat({ icon: Icon, label, value }: { icon: React.ComponentType<{ size?: number }>; label: string; value: string | number }) {
  return <div className="dash-card flex items-center gap-4"><div className="flex h-10 w-10 items-center justify-center rounded-lg border border-gold/25 bg-gold/[0.07] text-gold"><Icon size={18} /></div><div><p className="text-[10px] uppercase tracking-wider text-white/40">{label}</p><p className="mt-1 font-display text-3xl text-[#f7f1e2]">{value}</p></div></div>;
}
