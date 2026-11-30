"use client";

import { useCallback, useEffect, useState } from "react";
import { formatDisplayDate, formatDisplayTime, formatINR, businessDate, addDays } from "@/lib/time";
import type { PublicReservation, SessionUser } from "@/lib/types";
import { Bell, Check, Clock3, Loader2, Search, X, Plus, Minus } from "lucide-react";

export function useAdminData<T>(view: string, intervalMs = 0) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    try {
      const response = await fetch(`/api/admin?view=${view}`, { cache: "no-store" });
      const json = await response.json();
      if (!json.ok) throw new Error(json.error);
      setData(json.data);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load data.");
    } finally {
      setLoading(false);
    }
  }, [view]);

  useEffect(() => {
    refresh();
    if (!intervalMs) return;
    const timer = setInterval(refresh, intervalMs);
    return () => clearInterval(timer);
  }, [refresh, intervalMs]);

  return { data, loading, error, refresh, setData };
}

export async function adminAction(body: unknown) {
  const response = await fetch("/api/admin", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = await response.json();
  if (!json.ok) throw new Error(json.error);
  return json.data;
}

export async function patchReservation(id: string, body: unknown) {
  const response = await fetch(`/api/reservations/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = await response.json();
  if (!json.ok) throw new Error(json.error);
  return json.data;
}

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    confirmed: "border-gold/40 bg-gold/10 text-gold",
    pending_payment: "border-amber-400/30 bg-amber-400/10 text-amber-300",
    arrived: "border-sky-400/30 bg-sky-400/10 text-sky-300",
    occupied: "border-violet-400/30 bg-violet-400/10 text-violet-300",
    completed: "border-emerald-400/30 bg-emerald-400/10 text-emerald-300",
    cancelled: "border-red-400/30 bg-red-400/10 text-red-300",
    no_show: "border-red-400/30 bg-red-400/10 text-red-300",
    verified: "border-emerald-400/30 bg-emerald-400/10 text-emerald-300",
    pending: "border-amber-400/30 bg-amber-400/10 text-amber-300",
    rejected: "border-red-400/30 bg-red-400/10 text-red-300",
    refunded: "border-sky-400/30 bg-sky-400/10 text-sky-300",
  };
  return <span className={`badge whitespace-nowrap ${map[status] ?? "border-white/15 bg-white/5 text-white/60"}`}>{status.replace(/_/g, " ")}</span>;
}

type Stats = {
  todayBookings: number; tomorrowBookings: number; upcoming: number; pendingPayments: number;
  activeTables: number; occupiedNow: number; todaysRevenue: number; refundsPending: number;
};

export function Overview() {
  const stats = useAdminData<Stats>("stats", 30000);
  const summary = useAdminData<{ byStatus: Array<{ status: string; n: number }>; byHour: Array<{ arrival_time: string; n: number }>; revenueByDay: Array<{ day: string; total: number }> }>("summary", 30000);
  const bookings = useAdminData<PublicReservation[]>("reservations", 30000);
  const today = businessDate();
  const todays = (bookings.data ?? []).filter((b) => b.date === today).sort((a, b) => a.arrival_time.localeCompare(b.arrival_time));
  const pending = (bookings.data ?? []).filter((b) => b.status === "pending_payment");

  const cards = [
    { label: "Today's bookings", value: stats.data?.todayBookings ?? "—", sub: "Active reservations" },
    { label: "Tomorrow", value: stats.data?.tomorrowBookings ?? "—", sub: "Already reserved" },
    { label: "Upcoming", value: stats.data?.upcoming ?? "—", sub: "Confirmed & pending" },
    { label: "Pending payments", value: stats.data?.pendingPayments ?? "—", sub: "Awaiting verification" },
    { label: "Tables occupied", value: `${stats.data?.occupiedNow ?? "—"}/${stats.data?.activeTables ?? "—"}`, sub: "Live right now" },
    { label: "Today's revenue", value: formatINR(stats.data?.todaysRevenue ?? 0), sub: "Verified payments" },
  ];

  const maxRevenue = Math.max(1, ...(summary.data?.revenueByDay ?? []).map((r) => r.total));

  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map((card) => (
          <div key={card.label} className="dash-card">
            <p className="text-[10px] uppercase tracking-[0.16em] text-white/40">{card.label}</p>
            <p className="mt-3 font-display text-4xl text-[#f7f1e2]">{card.value}</p>
            <p className="mt-2 text-[11px] text-white/30">{card.sub}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <div className="dash-card">
          <h2 className="font-display text-2xl text-[#f7f1e2]">Today&apos;s reservations</h2>
          <p className="mt-1 text-xs text-white/35">{formatDisplayDate(today)} · {todays.length} bookings</p>
          <BookingTable bookings={todays.slice(0, 12)} refresh={() => { bookings.refresh(); stats.refresh(); }} />
        </div>
        <div className="space-y-6">
          <div className="dash-card">
            <h2 className="font-display text-2xl text-[#f7f1e2]">Revenue · 7 days</h2>
            <div className="mt-6 space-y-3">
              {(summary.data?.revenueByDay ?? []).slice().reverse().map((row) => (
                <div key={row.day}>
                  <div className="flex justify-between text-[11px] text-white/45"><span>{row.day.slice(5)}</span><span className="text-gold">₹{row.total}</span></div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                    <div className="h-full rounded-full bg-gradient-to-r from-gold/60 to-gold" style={{ width: `${(row.total / maxRevenue) * 100}%` }} />
                  </div>
                </div>
              ))}
              {!summary.data?.revenueByDay?.length && <p className="text-sm text-white/30">No revenue data yet.</p>}
            </div>
          </div>
          <div className="dash-card">
            <h2 className="font-display text-2xl text-[#f7f1e2]">Needs attention</h2>
            {pending.length === 0 ? <p className="mt-4 text-sm text-white/35">No pending payments. All clear.</p> : (
              <div className="mt-4 space-y-3">
                {pending.slice(0, 5).map((booking) => (
                  <div key={booking.id} className="flex items-center justify-between gap-3 rounded-lg border border-white/[0.07] p-3">
                    <div className="min-w-0">
                      <p className="truncate text-xs text-white/75">{booking.booking_ref} · {booking.customer_name}</p>
                      <p className="text-[10px] text-white/35">{formatINR(booking.advance_amount)} · {booking.table_label}</p>
                    </div>
                    <StatusBadge status={booking.status} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
      {(stats.error || bookings.error) && <p className="text-sm text-red-300">{stats.error || bookings.error}</p>}
    </div>
  );
}

export function BookingTable({ bookings, refresh }: { bookings: PublicReservation[]; refresh: () => void }) {
  const [selected, setSelected] = useState<PublicReservation | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function act(action: () => Promise<unknown>) {
    setBusy(true); setMessage("");
    try { await action(); refresh(); setSelected(null); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Action failed."); }
    finally { setBusy(false); }
  }

  return (
    <>
      {message && <p className="mt-4 rounded-lg border border-red-500/30 bg-red-500/[0.06] px-3 py-2 text-xs text-red-200">{message}</p>}
      <div className="mt-5 overflow-x-auto">
        <table className="w-full min-w-[720px] text-left text-xs">
          <thead className="border-b border-white/[0.08] text-[10px] uppercase tracking-[0.14em] text-white/35">
            <tr><th className="pb-3">Booking</th><th className="pb-3">Guest</th><th className="pb-3">Date / Time</th><th className="pb-3">Table</th><th className="pb-3">Amount</th><th className="pb-3">Status</th><th className="pb-3" /></tr>
          </thead>
          <tbody className="divide-y divide-white/[0.05]">
            {bookings.map((booking) => (
              <tr key={booking.id} className="text-white/65 transition hover:bg-white/[0.02]">
                <td className="py-3 font-mono text-gold">{booking.booking_ref}</td>
                <td className="py-3"><span className="block text-white/80">{booking.customer_name}</span><span className="text-white/30">{booking.customer_mobile}</span></td>
                <td className="py-3"><span className="block">{formatDisplayDate(booking.date)}</span><span className="text-white/35">{formatDisplayTime(booking.arrival_time)} – {formatDisplayTime(booking.exit_time)}</span></td>
                <td className="py-3">{booking.table_label}</td>
                <td className="py-3 text-gold">{formatINR(booking.advance_amount)}</td>
                <td className="py-3"><StatusBadge status={booking.status} /></td>
                <td className="py-3 text-right"><button onClick={() => setSelected(booking)} className="rounded-md border border-white/10 px-2.5 py-1 text-[10px] uppercase tracking-wider text-white/50 hover:border-gold/40 hover:text-gold">Manage</button></td>
              </tr>
            ))}
            {bookings.length === 0 && <tr><td colSpan={7} className="py-10 text-center text-white/30">No reservations found.</td></tr>}
          </tbody>
        </table>
      </div>

      {selected && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm" onClick={() => setSelected(null)}>
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-white/10 bg-[#0e0e0e] p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[10px] uppercase tracking-[0.2em] text-white/35">Manage reservation</p>
                <h3 className="mt-1 font-display text-3xl text-gold">{selected.booking_ref}</h3>
              </div>
              <button onClick={() => setSelected(null)} className="text-white/40 hover:text-white"><X size={18} /></button>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-4 rounded-xl border border-white/[0.07] p-4 text-xs">
              <Info label="Guest" value={selected.customer_name} />
              <Info label="Mobile" value={selected.customer_mobile} />
              <Info label="Table" value={selected.table_label} />
              <Info label="Duration" value={`${selected.duration_min} min`} />
              <Info label="Arrival" value={formatDisplayTime(selected.arrival_time)} />
              <Info label="Exit" value={formatDisplayTime(selected.exit_time)} />
              <Info label="Amount" value={formatINR(selected.advance_amount)} />
              <Info label="Payment" value={selected.payment_status} />
              {selected.occasion && <Info label="Occasion" value={selected.occasion} />}
              {selected.special_request && <Info label="Request" value={selected.special_request} />}
            </div>
            {selected.internal_notes && <p className="mt-4 rounded-lg bg-white/[0.03] p-3 text-[11px] text-white/45">Notes: {selected.internal_notes}</p>}

            <p className="field-label mt-6">Update status</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {(["arrived", "occupied", "completed", "no_show"] as const).map((status) => (
                <button key={status} disabled={busy || selected.status === status} onClick={() => act(() => patchReservation(selected.id, { action: "status", status }))} className="dash-input w-auto px-3 py-1.5 text-[10px] uppercase tracking-wider hover:border-gold/50 disabled:opacity-30">
                  {status.replace("_", " ")}
                </button>
              ))}
            </div>

            <ExtendControl reservation={selected} busy={busy} onExtend={(minutes) => act(() => patchReservation(selected.id, { action: "extend", extraMinutes: minutes }))} />

            <p className="field-label mt-6">Internal note</p>
            <form onSubmit={(e) => { e.preventDefault(); const form = e.currentTarget; const input = form.elements.namedItem("note") as HTMLInputElement; act(() => patchReservation(selected.id, { action: "note", note: input.value })); input.value = ""; }} className="mt-2 flex gap-2">
              <input name="note" className="dash-input" placeholder="Add an internal note" required />
              <button className="rounded-lg bg-gold px-4 text-xs font-semibold text-ink" disabled={busy}>Add</button>
            </form>

            <div className="mt-6 flex flex-wrap gap-3 border-t border-white/[0.07] pt-5">
              <button disabled={busy} onClick={() => act(async () => { const r = await fetch("/api/notifications", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ reservationId: selected.id }) }); if (!r.ok) throw new Error("Could not schedule reminder"); })} className="ghost-button !px-4 !py-2 !text-[10px]">
                <Bell size={12} /> Remind
              </button>
              <button disabled={busy || ["cancelled", "no_show", "completed"].includes(selected.status)} onClick={() => act(() => patchReservation(selected.id, { action: "cancel", reason: "Cancelled by staff" }))} className="ghost-button !px-4 !py-2 !text-[10px] hover:!border-red-400/50 hover:!text-red-300">
                <X size={12} /> Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function ExtendControl({ reservation, busy, onExtend }: { reservation: PublicReservation; busy: boolean; onExtend: (minutes: number) => void }) {
  const [extra, setExtra] = useState(30);
  return (
    <div className="mt-6">
      <p className="field-label">Extend reservation</p>
      <div className="mt-2 flex items-center gap-2">
        <button onClick={() => setExtra(Math.max(15, extra - 15))} className="dash-input w-auto p-2"><Minus size={13} /></button>
        <span className="w-20 text-center text-sm text-white/80">{extra} min</span>
        <button onClick={() => setExtra(Math.min(240, extra + 15))} className="dash-input w-auto p-2"><Plus size={13} /></button>
        <button disabled={busy} onClick={() => onExtend(extra)} className="ml-auto rounded-lg border border-gold/40 px-4 py-2 text-[10px] uppercase tracking-wider text-gold hover:bg-gold/10">Apply</button>
      </div>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return <div><p className="text-[9px] uppercase tracking-wider text-white/30">{label}</p><p className="mt-1 capitalize text-white/75">{value}</p></div>;
}

export function BookingsView() {
  const { data, loading, error, refresh } = useAdminData<PublicReservation[]>("reservations", 20000);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [date, setDate] = useState("all");
  const [creating, setCreating] = useState(false);

  const filtered = (data ?? []).filter((booking) => {
    const matchesSearch = [booking.booking_ref, booking.customer_name, booking.customer_mobile].some((v) => v.toLowerCase().includes(search.toLowerCase()));
    return matchesSearch && (status === "all" || booking.status === status) && (date === "all" || booking.date === date);
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
          <input className="dash-input pl-9" placeholder="Search booking ID, guest or mobile" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className="dash-input w-auto" value={status} onChange={(e) => setStatus(e.target.value)}>
          {["all", "pending_payment", "confirmed", "arrived", "occupied", "completed", "cancelled", "no_show"].map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}
        </select>
        <input type="date" className="dash-input w-auto" value={date === "all" ? "" : date} onChange={(e) => setDate(e.target.value || "all")} />
        <button onClick={() => setCreating(true)} className="gold-button !px-5 !py-2.5 !text-[10px]"><Plus size={13} /> Instant booking</button>
      </div>
      <div className="dash-card">
        {loading ? <Loading /> : error ? <p className="text-sm text-red-300">{error}</p> : <BookingTable bookings={filtered} refresh={refresh} />}
      </div>
      {creating && <InstantBooking onClose={() => setCreating(false)} onCreated={() => { refresh(); setCreating(false); }} />}
    </div>
  );
}

export function InstantBooking({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const today = businessDate();
  const [form, setForm] = useState({ date: today, arrivalTime: "19:00", durationMin: 90, tableId: "table-1", name: "", mobile: "", paymentMethod: "cash" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const dates = Array.from({ length: 8 }, (_, i) => addDays(today, i));

  async function submit(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError("");
    try { await adminAction({ action: "instant_booking", ...form }); onCreated(); }
    catch (err) { setError(err instanceof Error ? err.message : "Booking failed."); }
    finally { setBusy(false); }
  }

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm" onClick={onClose}>
      <form onSubmit={submit} className="w-full max-w-lg rounded-2xl border border-white/10 bg-[#0e0e0e] p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between"><h2 className="font-display text-3xl text-[#f7f1e2]">Instant booking</h2><button type="button" onClick={onClose} className="text-white/40"><X size={18} /></button></div>
        <p className="mt-2 text-xs text-white/40">Staff bookings bypass the online cutoff and are confirmed immediately.</p>
        {error && <p className="mt-4 rounded-lg border border-red-500/30 bg-red-500/[0.06] px-3 py-2 text-xs text-red-200">{error}</p>}
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div><label className="field-label">Date</label><select className="dash-input" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })}>{dates.map((d) => <option key={d}>{d}</option>)}</select></div>
          <div><label className="field-label">Arrival</label><input className="dash-input" type="time" value={form.arrivalTime} onChange={(e) => setForm({ ...form, arrivalTime: e.target.value })} required /></div>
          <div><label className="field-label">Duration</label><select className="dash-input" value={form.durationMin} onChange={(e) => setForm({ ...form, durationMin: Number(e.target.value) })}>{[90, 120, 150, 180].map((d) => <option key={d}>{d}</option>)}</select></div>
          <div><label className="field-label">Table</label><select className="dash-input" value={form.tableId} onChange={(e) => setForm({ ...form, tableId: e.target.value })}>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={`table-${n}`}>Table {n}</option>)}</select></div>
          <div><label className="field-label">Guest name</label><input className="dash-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
          <div><label className="field-label">Mobile</label><input className="dash-input" value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} required /></div>
          <div className="sm:col-span-2"><label className="field-label">Payment method</label><select className="dash-input" value={form.paymentMethod} onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}><option value="cash">Cash</option><option value="upi">UPI</option><option value="card">Card</option></select></div>
        </div>
        <button className="gold-button mt-7 w-full" disabled={busy}>{busy ? "Creating…" : "Create confirmed booking"}</button>
      </form>
    </div>
  );
}

export function CalendarView() {
  const { data, loading, refresh } = useAdminData<PublicReservation[]>("reservations", 30000);
  const today = businessDate();
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i));
  const tableIds = [1, 2, 3, 4, 5];
  return (
    <div className="dash-card overflow-x-auto">
      <h2 className="font-display text-2xl text-[#f7f1e2]">7-day table calendar</h2>
      {loading ? <Loading /> : (
        <table className="mt-6 w-full min-w-[900px] border-collapse text-xs">
          <thead><tr><th className="w-28 p-2 text-left text-[10px] uppercase text-white/35">Table</th>{days.map((d) => <th key={d} className="p-2 text-left text-[10px] uppercase text-white/35">{formatDisplayDate(d)}</th>)}</tr></thead>
          <tbody>
            {tableIds.map((n) => (
              <tr key={n} className="border-t border-white/[0.06]">
                <td className="p-2 text-white/70">Table {n}</td>
                {days.map((d) => {
                  const bookings = (data ?? []).filter((b) => b.date === d && b.table_id === `table-${n}` && !["cancelled", "no_show"].includes(b.status));
                  return (
                    <td key={d} className="p-2 align-top">
                      {bookings.length === 0 ? <span className="text-white/20">—</span> : bookings.map((b) => (
                        <div key={b.id} className="mb-1 rounded border border-gold/20 bg-gold/[0.05] p-1.5">
                          <p className="font-mono text-[10px] text-gold">{b.booking_ref}</p>
                          <p className="text-[10px] text-white/55">{formatDisplayTime(b.arrival_time)} · {b.customer_name}</p>
                        </div>
                      ))}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <button onClick={refresh} className="mt-4 text-[10px] uppercase tracking-wider text-white/35 hover:text-gold">Refresh</button>
    </div>
  );
}

export function TablesView() {
  const { data, loading } = useAdminData<PublicReservation[]>("reservations", 30000);
  const today = businessDate();
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
      {[1, 2, 3, 4, 5].map((n) => {
        const bookings = (data ?? []).filter((b) => b.date === today && b.table_id === `table-${n}` && !["cancelled", "no_show"].includes(b.status)).sort((a, b) => a.arrival_time.localeCompare(b.arrival_time));
        return (
          <div key={n} className="dash-card">
            <div className="flex items-center justify-between"><h3 className="font-display text-2xl text-[#f7f1e2]">Table {n}</h3><StatusBadge status={bookings.some((b) => b.status === "occupied") ? "occupied" : bookings.length ? "confirmed" : "available"} /></div>
            <p className="mt-1 text-[11px] text-white/35">{bookings.length} booking{bookings.length === 1 ? "" : "s"} today</p>
            <div className="mt-5 space-y-3">
              {bookings.length === 0 && <p className="text-xs text-white/25">No reservations today.</p>}
              {bookings.map((b) => <div key={b.id} className="rounded-lg border border-white/[0.07] p-3"><p className="font-mono text-[10px] text-gold">{b.booking_ref}</p><p className="mt-1 text-xs text-white/60">{formatDisplayTime(b.arrival_time)} – {formatDisplayTime(b.exit_time)}</p><p className="mt-1 text-[10px] text-white/35">{b.customer_name}</p></div>)}
            </div>
          </div>
        );
      })}
      {loading && <Loading />}
    </div>
  );
}

export function Loading() {
  return <div className="flex items-center justify-center gap-2 py-10 text-xs text-white/35"><Loader2 size={15} className="animate-spin" /> Loading…</div>;
}
