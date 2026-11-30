"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Search, ArrowRight, MessageCircle, XCircle, CalendarDays, Clock3, ReceiptText } from "lucide-react";
import type { PublicReservation } from "@/lib/types";
import { formatDisplayDate, formatDisplayTime, formatINR } from "@/lib/time";
import { whatsappMessage } from "@/lib/site-config";

export function MyBooking() {
  const [reference, setReference] = useState("");
  const [mobile, setMobile] = useState("");
  const [booking, setBooking] = useState<PublicReservation | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState("");

  async function lookup(event: React.FormEvent) {
    event.preventDefault();
    setError(""); setNotice(""); setLoading(true);
    try {
      const response = await fetch("/api/reservations/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reference, mobile }),
      });
      const json = await response.json();
      if (!json.ok) { setBooking(null); setError(json.error); return; }
      setBooking(json.data);
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function cancel() {
    if (!booking || !window.confirm("Cancel this reservation? Refunds follow our cancellation policy.")) return;
    setLoading(true);
    const response = await fetch("/api/reservations/cancel", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reference: booking.booking_ref, mobile: booking.customer_mobile }),
    });
    const json = await response.json();
    setLoading(false);
    if (!json.ok) { setError(json.error); return; }
    setBooking(json.data);
    setNotice("Your reservation has been cancelled. Refund status will be updated by our team.");
  }

  return (
    <div className="container-x pb-28 pt-32 sm:pt-40">
      <div className="mx-auto max-w-3xl text-center">
        <p className="eyebrow">My Booking</p>
        <h1 className="display-title mt-5 text-[#f7f1e2]">Find your <span className="gold-text italic">reservation.</span></h1>
        <p className="mt-5 text-sm text-white/45">Enter the Booking ID from your confirmation and the mobile number used at the time of booking.</p>
      </div>

      <motion.form onSubmit={lookup} className="glass-card mx-auto mt-12 max-w-2xl p-6 sm:p-9">
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className="field-label">Booking ID</label>
            <input className="field" placeholder="ZST-123456" value={reference} onChange={(e) => setReference(e.target.value)} required />
          </div>
          <div>
            <label className="field-label">Mobile number</label>
            <input className="field" placeholder="10-digit mobile number" inputMode="numeric" value={mobile} onChange={(e) => setMobile(e.target.value)} required />
          </div>
        </div>
        {error && <p className="mt-5 rounded-lg border border-red-500/30 bg-red-500/[0.07] px-4 py-3 text-sm text-red-200">{error}</p>}
        <button className="gold-button mt-7 w-full sm:w-auto" disabled={loading}>
          <Search size={14} /> {loading ? "Searching…" : "Find My Booking"}
        </button>
      </motion.form>

      {notice && <p className="mx-auto mt-6 max-w-2xl rounded-lg border border-gold/25 bg-gold/[0.05] px-4 py-3 text-sm text-gold">{notice}</p>}

      {booking && (
        <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} className="glass-card mx-auto mt-8 max-w-3xl overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.07] p-6 sm:p-8">
            <div>
              <p className="text-[10px] uppercase tracking-[0.2em] text-white/40">Booking ID</p>
              <p className="mt-1 font-display text-3xl tracking-[0.08em] text-gold">{booking.booking_ref}</p>
            </div>
            <StatusPill status={booking.status} />
          </div>
          <div className="grid gap-x-8 gap-y-5 p-6 sm:grid-cols-2 sm:p-8">
            <Detail icon={CalendarDays} label="Date" value={formatDisplayDate(booking.date)} />
            <Detail icon={Clock3} label="Arrival – Exit" value={`${formatDisplayTime(booking.arrival_time)} – ${formatDisplayTime(booking.exit_time)}`} />
            <Detail icon={ReceiptText} label="Table" value={booking.table_label} />
            <Detail icon={Clock3} label="Duration" value={`${booking.duration_min} minutes`} />
            <Detail label="Guest" value={booking.customer_name} />
            <Detail label="Mobile" value={booking.customer_mobile} />
            <Detail label="Reservation amount" value={formatINR(booking.advance_amount)} />
            <Detail label="Advance paid" value={formatINR(booking.payments.filter((p) => p.status === "verified").reduce((sum, p) => sum + p.amount, 0))} />
            <Detail label="Payment status" value={booking.payment_status.replace("_", " ")} />
            <Detail label="Refund status" value={booking.refunds[0]?.status ?? "Not applicable"} />
            {booking.occasion && <Detail label="Occasion" value={booking.occasion} />}
            {booking.special_request && <Detail label="Special request" value={booking.special_request} />}
          </div>
          <div className="flex flex-wrap gap-3 border-t border-white/[0.07] p-6 sm:p-8">
            <a href={whatsappMessage(`Hello ZISTEA, I need help with booking ${booking.booking_ref}.`)} target="_blank" rel="noreferrer" className="gold-button">
              <MessageCircle size={14} /> Contact Us
            </a>
            {!["cancelled", "no_show", "completed"].includes(booking.status) && (
              <button onClick={cancel} disabled={loading} className="ghost-button hover:!border-red-400/50 hover:!text-red-300">
                <XCircle size={14} /> Cancel Booking
              </button>
            )}
            <Link href="/reserve" className="ml-auto flex items-center gap-2 text-xs text-white/45 hover:text-gold">Book again <ArrowRight size={13} /></Link>
          </div>
        </motion.div>
      )}
    </div>
  );
}

function StatusPill({ status }: { status: string }) {
  const colors: Record<string, string> = {
    confirmed: "border-gold/40 bg-gold/10 text-gold",
    pending_payment: "border-amber-400/30 bg-amber-400/10 text-amber-300",
    completed: "border-emerald-400/30 bg-emerald-400/10 text-emerald-300",
    cancelled: "border-red-400/30 bg-red-400/10 text-red-300",
    no_show: "border-red-400/30 bg-red-400/10 text-red-300",
  };
  return <span className={`badge ${colors[status] ?? "border-white/15 bg-white/5 text-white/60"}`}>{status.replace("_", " ")}</span>;
}

function Detail({ icon: Icon, label, value }: { icon?: React.ComponentType<{ size?: number; className?: string }>; label: string; value: string }) {
  return (
    <div className="flex gap-3">
      {Icon && <Icon size={16} className="mt-0.5 shrink-0 text-gold/60" />}
      <div>
        <p className="text-[10px] uppercase tracking-[0.16em] text-white/35">{label}</p>
        <p className="mt-1 text-sm capitalize text-white/80">{value}</p>
      </div>
    </div>
  );
}
