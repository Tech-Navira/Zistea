"use client";

import { useEffect, useState } from "react";
import { formatINR } from "@/lib/time";
import { Check, X, Search, Save, Plus } from "lucide-react";
import { useAdminData, StatusBadge, Loading, BookingTable, InstantBooking } from "./AdminViews";

type PaymentRow = {
  id: string; reservation_id: string; amount: number; method: string; utr: string | null;
  reference: string | null; status: string; created_at: string; verified_at: string | null;
  verified_by: string | null; booking_ref: string; customer_name: string;
};
type RefundRow = { id: string; amount: number; reason: string; status: string; booking_ref: string; customer_name: string };
type CustomerRow = { id: string; name: string; mobile: string; created_at: string };
type NotificationRow = { id: string; template: string; recipient: string; status: string; scheduled_for: string; sent_at: string | null; error: string | null; booking_ref?: string };
type LogRow = { id: string; actor: string; actor_role: string | null; action: string; entity: string; entity_id: string | null; created_at: string };

export function PaymentsView() {
  const payments = useAdminData<PaymentRow[]>("payments", 20000);
  const bookings = useAdminData<Array<{ id: string; booking_ref: string; customer_name: string; table_label: string }>>("reservations", 20000);
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");
  const [recording, setRecording] = useState(false);

  async function act(body: unknown) {
    setNotice("");
    try {
      const response = await fetch("/api/payments", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const json = await response.json();
      if (!json.ok) throw new Error(json.error);
      payments.refresh();
    } catch (err) { setNotice(err instanceof Error ? err.message : "Action failed."); }
  }

  async function verify(paymentId: string) {
    setNotice("");
    const response = await fetch("/api/payments/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ paymentId }) });
    const json = await response.json();
    if (!json.ok) setNotice(json.error); else payments.refresh();
  }

  const rows = (payments.data ?? []).filter((p) => [p.booking_ref, p.customer_name, p.utr ?? ""].some((v) => v.toLowerCase().includes(search.toLowerCase())));

  return (
    <div className="space-y-6">
      {notice && <p className="rounded-lg border border-red-500/30 bg-red-500/[0.06] px-4 py-3 text-xs text-red-200">{notice}</p>}
      <div className="flex flex-wrap gap-3">
        <div className="relative min-w-[220px] flex-1"><Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30" /><input className="dash-input pl-9" placeholder="Search payments" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
        <button onClick={() => setRecording(true)} className="gold-button !px-5 !py-2 !text-[10px]"><Plus size={13} /> Record payment</button>
      </div>
      <div className="dash-card overflow-x-auto">
        {payments.loading ? <Loading /> : (
          <table className="w-full min-w-[800px] text-left text-xs">
            <thead className="border-b border-white/[0.08] text-[10px] uppercase tracking-[0.14em] text-white/35">
              <tr><th className="pb-3">Booking</th><th className="pb-3">Guest</th><th className="pb-3">Amount</th><th className="pb-3">Method</th><th className="pb-3">UTR</th><th className="pb-3">Status</th><th className="pb-3">Date</th><th className="pb-3" /></tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {rows.map((p) => (
                <tr key={p.id} className="text-white/65">
                  <td className="py-3 font-mono text-gold">{p.booking_ref}</td>
                  <td className="py-3">{p.customer_name}</td>
                  <td className="py-3 text-gold">{formatINR(p.amount)}</td>
                  <td className="py-3 uppercase">{p.method}</td>
                  <td className="py-3 font-mono text-[10px] text-white/45">{p.utr ?? "—"}</td>
                  <td className="py-3"><StatusBadge status={p.status} /></td>
                  <td className="py-3 text-white/35">{p.created_at.slice(0, 10)}</td>
                  <td className="py-3 text-right">
                    {p.status === "pending" && (
                      <div className="flex justify-end gap-2">
                        <button onClick={() => verify(p.id)} className="rounded border border-emerald-400/30 px-2 py-1 text-[10px] text-emerald-300 hover:bg-emerald-400/10"><Check size={11} className="inline" /> Verify</button>
                        <button onClick={() => act({ action: "reject", paymentId: p.id })} className="rounded border border-red-400/30 px-2 py-1 text-[10px] text-red-300 hover:bg-red-400/10"><X size={11} className="inline" /> Reject</button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan={8} className="py-10 text-center text-white/30">No payments found.</td></tr>}
            </tbody>
          </table>
        )}
      </div>
      {recording && <RecordPayment reservations={bookings.data ?? []} onClose={() => setRecording(false)} onDone={(body) => { act(body); setRecording(false); }} />}
    </div>
  );
}

function RecordPayment({ reservations, onClose, onDone }: { reservations: Array<{ id: string; booking_ref: string; customer_name: string }>; onClose: () => void; onDone: (body: unknown) => void }) {
  const [form, setForm] = useState({ reservationId: reservations[0]?.id ?? "", amount: 300, method: "cash" });
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-4" onClick={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); onDone({ action: "record", ...form, amount: Number(form.amount) }); }} className="w-full max-w-md rounded-2xl border border-white/10 bg-[#0e0e0e] p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between"><h3 className="font-display text-3xl text-[#f7f1e2]">Record payment</h3><button type="button" onClick={onClose} className="text-white/40"><X size={18} /></button></div>
        <div className="mt-6 space-y-4">
          <div><label className="field-label">Reservation</label><select className="dash-input" value={form.reservationId} onChange={(e) => setForm({ ...form, reservationId: e.target.value })}>{reservations.map((r) => <option key={r.id} value={r.id}>{r.booking_ref} · {r.customer_name}</option>)}</select></div>
          <div><label className="field-label">Amount (₹)</label><input className="dash-input" type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })} /></div>
          <div><label className="field-label">Method</label><select className="dash-input" value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })}><option value="cash">Cash</option><option value="upi">UPI</option><option value="card">Card</option></select></div>
        </div>
        <button className="gold-button mt-7 w-full">Record as verified</button>
      </form>
    </div>
  );
}

export function RefundsView() {
  const [refunds, setRefunds] = useState<RefundRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");
  async function loadRefunds() {
    const r = await fetch("/api/refunds"); const j = await r.json();
    if (j.ok) setRefunds(j.data);
    setLoading(false);
  }
  useEffect(() => { loadRefunds(); }, []);
  async function process(id: string) {
    const r = await fetch("/api/refunds", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ refundId: id }) });
    const j = await r.json(); if (!j.ok) setNotice(j.error); else loadRefunds();
  }
  return (
    <div className="dash-card">
      <h2 className="font-display text-2xl text-[#f7f1e2]">Refund register</h2>
      {notice && <p className="mt-4 text-xs text-red-300">{notice}</p>}
      {loading && <Loading />}
      <table className="mt-6 w-full min-w-[600px] text-left text-xs">
        <thead className="border-b border-white/[0.08] text-[10px] uppercase text-white/35"><tr><th className="pb-3">Booking</th><th className="pb-3">Guest</th><th className="pb-3">Amount</th><th className="pb-3">Reason</th><th className="pb-3">Status</th><th className="pb-3" /></tr></thead>
        <tbody className="divide-y divide-white/[0.05]">
          {refunds.map((r) => <tr key={r.id} className="text-white/65"><td className="py-3 font-mono text-gold">{r.booking_ref}</td><td className="py-3">{r.customer_name}</td><td className="py-3">{formatINR(r.amount)}</td><td className="py-3">{r.reason}</td><td className="py-3"><StatusBadge status={r.status} /></td><td className="py-3 text-right">{r.status === "pending" && <button onClick={() => process(r.id)} className="rounded border border-gold/40 px-2 py-1 text-[10px] text-gold hover:bg-gold/10">Mark processed</button>}</td></tr>)}
          {refunds.length === 0 && <tr><td colSpan={6} className="py-10 text-center text-white/30">No refunds recorded.</td></tr>}
        </tbody>
      </table>
      <button onClick={loadRefunds} className="mt-4 text-[10px] uppercase tracking-wider text-white/35 hover:text-gold">Refresh</button>
    </div>
  );
}

export function CustomersView() {
  const { data, loading, error } = useAdminData<CustomerRow[]>("customers", 30000);
  const [search, setSearch] = useState("");
  const rows = (data ?? []).filter((c) => [c.name, c.mobile].some((v) => v.toLowerCase().includes(search.toLowerCase())));
  return (
    <div className="space-y-6">
      <div className="relative max-w-md"><Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30" /><input className="dash-input pl-9" placeholder="Search customers" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
      <div className="dash-card overflow-x-auto">
        {loading ? <Loading /> : error ? <p className="text-sm text-red-300">{error}</p> : (
          <table className="w-full min-w-[500px] text-left text-xs">
            <thead className="border-b border-white/[0.08] text-[10px] uppercase text-white/35"><tr><th className="pb-3">Name</th><th className="pb-3">Mobile</th><th className="pb-3">First booking</th></tr></thead>
            <tbody className="divide-y divide-white/[0.05]">{rows.map((c) => <tr key={c.id} className="text-white/65"><td className="py-3 text-white/80">{c.name}</td><td className="py-3">{c.mobile}</td><td className="py-3 text-white/35">{c.created_at.slice(0, 10)}</td></tr>)}{rows.length === 0 && <tr><td colSpan={3} className="py-10 text-center text-white/30">No customers yet.</td></tr>}</tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export function NotificationsView() {
  const { data, loading, error } = useAdminData<NotificationRow[]>("notifications", 30000);
  return (
    <div className="dash-card overflow-x-auto">
      <h2 className="font-display text-2xl text-[#f7f1e2]">WhatsApp notifications</h2>
      <p className="mt-2 text-xs text-white/35">Development mode: notifications are recorded as <span className="text-gold">Scheduled</span>. No automatic background messages are sent.</p>
      {loading ? <Loading /> : error ? <p className="mt-4 text-sm text-red-300">{error}</p> : (
        <table className="mt-6 w-full min-w-[700px] text-left text-xs">
          <thead className="border-b border-white/[0.08] text-[10px] uppercase text-white/35"><tr><th className="pb-3">Template</th><th className="pb-3">Recipient</th><th className="pb-3">Status</th><th className="pb-3">Scheduled</th><th className="pb-3">Error</th></tr></thead>
          <tbody className="divide-y divide-white/[0.05]">{(data ?? []).map((n) => <tr key={n.id} className="text-white/65"><td className="py-3 text-gold">{n.template.replace(/_/g, " ")}</td><td className="py-3">{n.recipient}</td><td className="py-3"><StatusBadge status={n.status} /></td><td className="py-3 text-white/35">{n.scheduled_for.slice(0, 16).replace("T", " ")}</td><td className="py-3 text-white/35">{n.error ?? "—"}</td></tr>)}{(data ?? []).length === 0 && <tr><td colSpan={5} className="py-10 text-center text-white/30">No notifications yet.</td></tr>}</tbody>
        </table>
      )}
    </div>
  );
}

export function LogsView() {
  const { data, loading, error } = useAdminData<LogRow[]>("logs", 30000);
  return (
    <div className="dash-card overflow-x-auto">
      <h2 className="font-display text-2xl text-[#f7f1e2]">Activity logs</h2>
      {loading ? <Loading /> : error ? <p className="mt-4 text-sm text-red-300">{error}</p> : (
        <table className="mt-6 w-full min-w-[700px] text-left text-xs">
          <thead className="border-b border-white/[0.08] text-[10px] uppercase text-white/35"><tr><th className="pb-3">Time</th><th className="pb-3">Actor</th><th className="pb-3">Action</th><th className="pb-3">Entity</th></tr></thead>
          <tbody className="divide-y divide-white/[0.05]">{(data ?? []).map((l) => <tr key={l.id} className="text-white/60"><td className="py-3 text-white/35">{l.created_at.slice(0, 16).replace("T", " ")}</td><td className="py-3">{l.actor} <span className="text-white/25">({l.actor_role ?? "system"})</span></td><td className="py-3 text-gold">{l.action}</td><td className="py-3">{l.entity}</td></tr>)}{(data ?? []).length === 0 && <tr><td colSpan={4} className="py-10 text-center text-white/30">No activity logged.</td></tr>}</tbody>
        </table>
      )}
    </div>
  );
}

type SettingsData = Record<string, string | number | boolean>;
export function SettingsView() {
  const { data, loading, refresh } = useAdminData<SettingsData>("settings");
  const [form, setForm] = useState<SettingsData>({});
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (data) setForm(data as SettingsData); }, [data]);
  const current = form;

  async function save(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setNotice("");
    try {
      const r = await fetch("/api/admin", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      const j = await r.json();
      if (!j.ok) throw new Error(j.error);
      setNotice("Settings saved. Changes take effect on the next request.");
      refresh();
    } catch (err) { setNotice(err instanceof Error ? err.message : "Could not save settings."); }
    finally { setBusy(false); }
  }

  if (loading && !data) return <Loading />;
  return (
    <form onSubmit={save} className="mx-auto max-w-4xl space-y-6">
      {notice && <p className="rounded-lg border border-gold/25 bg-gold/[0.05] px-4 py-3 text-xs text-gold">{notice}</p>}
      <SettingsGroup title="Business">
        <TextField label="Business name" value={current.businessName ?? ""} onChange={(v) => setForm({ ...current, businessName: v })} />
        <TextField label="Tagline" value={current.tagline ?? ""} onChange={(v) => setForm({ ...current, tagline: v })} />
        <TextField label="WhatsApp number" value={current.whatsapp ?? ""} onChange={(v) => setForm({ ...current, whatsapp: v })} />
        <TextField label="UPI ID" value={current.upiId ?? ""} onChange={(v) => setForm({ ...current, upiId: v })} />
        <TextField label="Opening time" value={current.openingTime ?? ""} onChange={(v) => setForm({ ...current, openingTime: v })} />
        <TextField label="Closing time" value={current.closingTime ?? ""} onChange={(v) => setForm({ ...current, closingTime: v })} />
      </SettingsGroup>
      <SettingsGroup title="Booking rules">
        <NumberField label="Active tables" value={Number(current.activeTables ?? 5)} onChange={(v) => setForm({ ...current, activeTables: v })} />
        <NumberField label="Advance booking days" value={Number(current.advanceBookingDays ?? 7)} onChange={(v) => setForm({ ...current, advanceBookingDays: v })} />
        <NumberField label="Online cutoff (minutes)" value={Number(current.onlineCutoffMinutes ?? 60)} onChange={(v) => setForm({ ...current, onlineCutoffMinutes: v })} />
        <NumberField label="Grace period (minutes)" value={Number(current.gracePeriodMinutes ?? 30)} onChange={(v) => setForm({ ...current, gracePeriodMinutes: v })} />
        <NumberField label="Reminder before exit (minutes)" value={Number(current.reminderMinutesBeforeExit ?? 20)} onChange={(v) => setForm({ ...current, reminderMinutesBeforeExit: v })} />
        <NumberField label="Cancellation refund window (hours)" value={Number(current.cancellationRefundHours ?? 24)} onChange={(v) => setForm({ ...current, cancellationRefundHours: v })} />
      </SettingsGroup>
      <SettingsGroup title="Pricing engine">
        <NumberField label="Base duration (minutes)" value={Number(current.baseDuration ?? 90)} onChange={(v) => setForm({ ...current, baseDuration: v })} />
        <NumberField label="Base price (₹)" value={Number(current.basePrice ?? 300)} onChange={(v) => setForm({ ...current, basePrice: v })} />
        <NumberField label="Additional time block (minutes)" value={Number(current.incrementMinutes ?? 30)} onChange={(v) => setForm({ ...current, incrementMinutes: v })} />
        <NumberField label="Price per block (₹)" value={Number(current.incrementPrice ?? 150)} onChange={(v) => setForm({ ...current, incrementPrice: v })} />
        <TextField label="Currency" value={current.currency ?? "INR"} onChange={(v) => setForm({ ...current, currency: v })} />
        <label className="flex items-center gap-3 text-xs text-white/60"><input type="checkbox" checked={Boolean(current.demoMode)} onChange={(e) => setForm({ ...current, demoMode: e.target.checked })} className="accent-[#d4af37]" /> Demo mode (notifications shown as Scheduled)</label>
      </SettingsGroup>
      <button className="gold-button" disabled={busy}><Save size={14} /> {busy ? "Saving…" : "Save settings"}</button>
    </form>
  );
}

function SettingsGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return <div className="dash-card"><h2 className="font-display text-2xl text-[#f7f1e2]">{title}</h2><div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{children}</div></div>;
}
function TextField({ label, value, onChange }: { label: string; value: string | number | boolean | undefined; onChange: (v: string) => void }) {
  return <div><label className="field-label">{label}</label><input className="dash-input" value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} /></div>;
}
function NumberField({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return <div><label className="field-label">{label}</label><input type="number" className="dash-input" value={value} onChange={(e) => onChange(Number(e.target.value))} /></div>;
}
