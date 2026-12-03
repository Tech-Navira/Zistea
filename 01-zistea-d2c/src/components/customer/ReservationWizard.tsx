"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, Copy, MessageCircle, ShieldCheck, Sparkles } from "lucide-react";
import { addDays, businessDate, businessTime, formatDisplayDate, formatDisplayTime, formatINR, minutesToTime, timeToMinutes } from "@/lib/time";
import { whatsappMessage } from "@/lib/site-config";
import type { PublicReservation } from "@/lib/types";

type Settings = {
  openingTime: string; closingTime: string; advanceBookingDays: number; onlineCutoffMinutes: number;
  baseDuration: number; basePrice: number; incrementMinutes: number; incrementPrice: number;
  upiId: string; whatsapp: string; demoMode: boolean; durationPresets: number[]; businessName: string;
};
type TableOption = { tableId: string; label: string; available: boolean; reason?: string };
type Availability = { open: boolean; message: string; tables: TableOption[]; exitTime: string; price: number };
type Upi = { uri: string; qrDataUrl: string; amount: number; upiId: string; merchant: string; bookingRef: string };
type Price = { durationMin: number; basePrice: number; extraBlocks: number; extraAmount: number; total: number };

const steps = ["Date & Time", "Duration & Table", "Your Details", "Review & Pay", "Confirmed"];

export function ReservationWizard() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [step, setStep] = useState(0);
  const [date, setDate] = useState(() => businessDate());
  const [time, setTime] = useState("");
  const [duration, setDuration] = useState(90);
  const [tableId, setTableId] = useState("");
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [occasion, setOccasion] = useState("");
  const [request, setRequest] = useState("");
  const [availability, setAvailability] = useState<Availability | null>(null);
  const [booking, setBooking] = useState<PublicReservation | null>(null);
  const [price, setPrice] = useState<Price | null>(null);
  const [upi, setUpi] = useState<Upi | null>(null);
  const [utr, setUtr] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [previewUpi, setPreviewUpi] = useState<Upi | null>(null);

  useEffect(() => {
    fetch("/api/public/settings")
      .then((r) => r.json())
      .then((json) => {
        if (json.ok) {
          setSettings(json.data);
          setDuration(json.data.durationPresets[0] ?? 90);
        }
      })
      .catch(() => setError("Could not load booking settings. Please refresh."));
  }, []);

  const dates = useMemo(() => {
    const today = businessDate();
    return Array.from({ length: settings?.advanceBookingDays ?? 7 }, (_, i) => addDays(today, i));
  }, [settings]);

  const slots = useMemo(() => {
    if (!settings) return [] as string[];
    const result: string[] = [];
    const start = timeToMinutes(settings.openingTime);
    const end = timeToMinutes(settings.closingTime) - settings.baseDuration;
    const cutoff = timeToMinutes(businessTime()) + settings.onlineCutoffMinutes;
    const isToday = date === businessDate();
    for (let m = start; m <= end; m += 30) {
      if (isToday && m <= cutoff) continue;
      result.push(minutesToTime(m));
    }
    return result;
  }, [settings, date]);

  useEffect(() => {
    setTableId("");
    setBooking(null);
    if (!date || !time || !duration) { setAvailability(null); return; }
    let cancelled = false;
    setLoading(true);
    fetch("/api/availability", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date, arrivalTime: time, durationMin: duration, online: true }),
    })
      .then(async (r) => {
        const json = await r.json();
        if (cancelled) return;
        if (!json.ok) { setAvailability({ open: false, message: json.error, tables: [], exitTime: "", price: 0 }); return; }
        setAvailability(json.data);
      })
      .catch(() => !cancelled && setError("Availability check failed. Please try again."))
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, [date, time, duration]);

  async function submitBooking() {
    setError("");
    if (!tableId) { setError("Please select a table."); return; }
    if (name.trim().length < 2 || mobile.replace(/\D/g, "").length < 10) {
      setError("Please enter your name and a valid 10-digit mobile number."); return;
    }
    setLoading(true);
    try {
      const response = await fetch("/api/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date, arrivalTime: time, durationMin: duration, tableId, name, mobile, occasion, specialRequest: request }),
      });
      const json = await response.json();
      if (!json.ok) throw new Error(json.error);
      setBooking(json.data.reservation);
      setPrice(json.data.price);
      setUpi(json.data.upi);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create your reservation.");
    } finally {
      setLoading(false);
    }
  }

  async function submitUtr() {
    if (!booking) return;
    if (utr.trim().length < 8) { setError("Enter the UPI reference number (UTR) from your payment."); return; }
    setError("");
    setLoading(true);
    try {
      const response = await fetch(`/api/reservations/${booking.id}/utr`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ utr }),
      });
      const json = await response.json();
      if (!json.ok) throw new Error(json.error);
      setBooking(json.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not record your UTR.");
    } finally {
      setLoading(false);
    }
  }

  function copy(text: string) {
    navigator.clipboard?.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  useEffect(() => {
    if (step !== 3 || !availability?.price) return;
    let cancelled = false;
    fetch(`/api/payment/qr?amount=${availability.price}&ref=PREVIEW`)
      .then((r) => r.json())
      .then((json) => { if (!cancelled && json.ok) setPreviewUpi(json.data); })
      .catch(() => { /* preview is optional; the live QR is generated on confirm */ });
    return () => { cancelled = true; };
  }, [step, availability?.price, settings?.upiId]);

  const selectedTable = availability?.tables.find((t) => t.tableId === tableId);

  return (
    <div className="container-x pb-28 pt-32 sm:pt-40">
      <div className="mx-auto max-w-5xl">
        <div className="text-center">
          <p className="eyebrow">Reservations</p>
          <h1 className="display-title mt-5 text-pearl">Reserve your <span className="gold-text italic">evening.</span></h1>
          <p className="mx-auto mt-5 max-w-xl text-[15px] leading-relaxed text-white/45">
            Five tables. One unforgettable experience. Every reservation is thoughtfully arranged for two.
          </p>
        </div>

        {/* Progress */}
        <div className="mt-14 flex items-center justify-between gap-2 overflow-x-auto pb-2">
          {steps.map((label, index) => (
            <button
              key={label}
              onClick={() => index < step && setStep(index)}
              disabled={index > step}
              className={`flex shrink-0 items-center gap-2 text-[13px] uppercase tracking-[0.16em] sm:text-[15px] ${
                index === step ? "text-gold" : index < step ? "text-white/55" : "text-white/20"
              }`}
            >
              <span className={`flex h-7 w-7 items-center justify-center rounded-full border text-[15px] ${
                index === step ? "border-gold bg-gold text-ink" : index < step ? "border-gold/50 text-gold" : "border-white/15"
              }`}>
                {index < step ? <Check size={12} /> : index + 1}
              </span>
              <span className="hidden sm:inline">{label}</span>
            </button>
          ))}
        </div>

        {error && (
          <div className="mt-6 rounded-xl border border-red-500/30 bg-red-500/[0.07] px-4 py-3 text-sm text-red-200">{error}</div>
        )}

        <div className="glass-card mt-8 p-6 sm:p-10">
          {/* STEP 1 */}
          {step === 0 && (
            <div>
              <StepHeading number="01" title="Choose your date & arrival" subtitle="Online booking is available up to 7 days ahead and closes 1 hour before arrival." />
              {!settings ? <p className="text-sm text-white/40">Loading booking windows…</p> : (
                <>
                  <p className="field-label mt-9">Date</p>
                  <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
                    {dates.map((d) => (
                      <button key={d} onClick={() => { setDate(d); setTime(""); }} className={`rounded-xl border px-2 py-4 text-center transition ${date === d ? "border-gold bg-gold/10 text-gold" : "border-white/10 text-white/55 hover:border-gold/40"}`}>
                        <span className="block text-[13px] uppercase tracking-widest opacity-60">{formatDisplayDate(d).split(" ")[0]}</span>
                        <span className="mt-1 block font-display text-2xl">{d.slice(-2)}</span>
                        <span className="block text-[13px] uppercase opacity-60">{formatDisplayDate(d).split(" ")[1]}</span>
                      </button>
                    ))}
                  </div>

                  <p className="field-label mt-9">Arrival time</p>
                  {slots.length === 0 ? (
                    <p className="rounded-xl border border-white/10 p-5 text-sm text-white/45">
                      No online slots remain today. Please call or WhatsApp us for a last-minute table.
                    </p>
                  ) : (
                    <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                      {slots.map((slot) => (
                        <button key={slot} onClick={() => setTime(slot)} className={`rounded-lg border px-2 py-3 text-xs transition ${time === slot ? "border-gold bg-gold/10 text-gold" : "border-white/10 text-white/55 hover:border-gold/40"}`}>
                          {formatDisplayTime(slot)}
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}
              <div className="mt-10 flex justify-end">
                <button onClick={() => setStep(1)} disabled={!time} className="gold-button">
                  Continue <ArrowRight size={14} />
                </button>
              </div>
            </div>
          )}

          {/* STEP 2 */}
          {step === 1 && (
            <div>
              <StepHeading number="02" title="Duration & available tables" subtitle="Your exit time and price are calculated instantly from the trusted server clock." />
              <p className="field-label mt-9">Duration</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {(settings?.durationPresets ?? [90, 120, 150, 180]).map((d) => (
                  <button key={d} onClick={() => setDuration(d)} className={`rounded-xl border px-3 py-4 text-sm transition ${duration === d ? "border-gold bg-gold/10 text-gold" : "border-white/10 text-white/55 hover:border-gold/40"}`}>
                    {d} min
                  </button>
                ))}
              </div>

              <div className="mt-8 rounded-xl border border-white/[0.08] bg-black/25 p-5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-[15px] uppercase tracking-[0.18em] text-white/40">Your slot</p>
                    <p className="mt-1 text-sm text-white/80">{formatDisplayDate(date)} · {formatDisplayTime(time)} → {availability ? formatDisplayTime(availability.exitTime) : "—"}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[15px] uppercase tracking-[0.18em] text-white/40">Advance</p>
                    <p className="font-display text-3xl text-gold">₹{availability?.price ?? 0}</p>
                  </div>
                </div>
              </div>

              {loading ? (
                <p className="mt-8 text-sm text-white/40">Checking live availability…</p>
              ) : (
                <>
                  <p className="field-label mt-9">Select a table</p>
                  {availability && availability.tables.length > 0 ? (
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                      {availability.tables.map((table) => (
                        <button
                          key={table.tableId}
                          disabled={!table.available}
                          onClick={() => setTableId(table.tableId)}
                          className={`relative rounded-xl border px-3 py-6 text-center transition ${
                            tableId === table.tableId ? "border-gold bg-gold/10 text-gold shadow-gold" :
                            table.available ? "border-white/10 text-white/70 hover:border-gold/50" :
                            "cursor-not-allowed border-white/[0.05] bg-white/[0.02] text-white/20 line-through"
                          }`}
                        >
                          {tableId === table.tableId && <Check size={13} className="absolute right-2 top-2" />}
                          <span className="font-display text-xl">{table.label}</span>
                          <span className="mt-2 block text-[13px] uppercase tracking-wider opacity-60">{table.available ? "Available" : "Reserved"}</span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-4 rounded-xl border border-white/10 p-5 text-sm text-white/45">
                      {availability?.message ?? "No tables available for this slot."}
                    </p>
                  )}
                </>
              )}
              <div className="mt-10 flex flex-wrap justify-between gap-3">
                <button onClick={() => setStep(0)} className="ghost-button"><ArrowLeft size={14} /> Back</button>
                <button onClick={() => setStep(2)} disabled={!tableId} className="gold-button">Continue <ArrowRight size={14} /></button>
              </div>
            </div>
          )}

          {/* STEP 3 */}
          {step === 2 && (
            <div>
              <StepHeading number="03" title="A few details" subtitle="Every ZISTEA reservation is automatically a couple booking — no guest count needed." />
              <div className="mt-9 grid gap-6 sm:grid-cols-2">
                <div>
                  <label className="field-label">Guest name</label>
                  <input className="field" placeholder="Your full name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} />
                </div>
                <div>
                  <label className="field-label">Mobile number</label>
                  <input className="field" placeholder="10-digit mobile number" inputMode="numeric" value={mobile} onChange={(e) => setMobile(e.target.value)} maxLength={15} />
                </div>
                <div>
                  <label className="field-label">Occasion <span className="normal-case tracking-normal opacity-60">(optional)</span></label>
                  <select className="field" value={occasion} onChange={(e) => setOccasion(e.target.value)}>
                    <option value="">Select an occasion</option>
                    {["Anniversary", "Birthday", "Date Night", "Celebration", "Business Dinner", "Just Because"].map((o) => <option key={o}>{o}</option>)}
                  </select>
                </div>
                <div>
                  <label className="field-label">Special request <span className="normal-case tracking-normal opacity-60">(optional)</span></label>
                  <input className="field" placeholder="A note for our team" value={request} onChange={(e) => setRequest(e.target.value)} maxLength={500} />
                </div>
              </div>
              <div className="mt-10 flex flex-wrap justify-between gap-3">
                <button onClick={() => setStep(1)} className="ghost-button"><ArrowLeft size={14} /> Back</button>
                <button onClick={() => setStep(3)} disabled={name.trim().length < 2 || mobile.replace(/\D/g, "").length < 10} className="gold-button">Review booking <ArrowRight size={14} /></button>
              </div>
            </div>
          )}

          {/* STEP 4 */}
          {step === 3 && (
            <div>
              <StepHeading number="04" title="Review & pay the advance" subtitle="Your table is held while you complete the advance payment. Verification is handled by our team." />
              <div className="mt-9 grid gap-8 lg:grid-cols-[1fr_1fr]">
                <div className="space-y-5">
                  <div className="rounded-xl border border-white/[0.08] bg-black/25 p-5">
                    <h3 className="text-[15px] uppercase tracking-[0.2em] text-gold">Reservation summary</h3>
                    <dl className="mt-4 space-y-3 text-sm">
                      <Row label="Date" value={formatDisplayDate(date)} />
                      <Row label="Arrival" value={formatDisplayTime(time)} />
                      <Row label="Exit" value={availability ? formatDisplayTime(availability.exitTime) : "—"} />
                      <Row label="Duration" value={`${duration} minutes`} />
                      <Row label="Table" value={selectedTable?.label ?? "—"} />
                      <Row label="Guest" value={name} />
                      <Row label="Mobile" value={mobile} />
                      {occasion && <Row label="Occasion" value={occasion} />}
                    </dl>
                  </div>

                  <div className="rounded-xl border border-gold/25 bg-gold/[0.04] p-5">
                    <h3 className="text-[15px] uppercase tracking-[0.2em] text-gold">Price breakdown</h3>
                    <dl className="mt-4 space-y-3 text-sm">
                      <Row label="Base (90 min)" value={`₹${settings?.basePrice ?? 300}`} />
                      <Row label={`Additional blocks × ₹${settings?.incrementPrice ?? 150}`} value={`₹${availability ? availability.price - (settings?.basePrice ?? 300) : 0}`} />
                      <div className="flex items-center justify-between border-t border-gold/20 pt-3">
                        <span className="text-white/70">Advance to pay</span>
                        <span className="font-display text-3xl text-gold">₹{availability?.price ?? 0}</span>
                      </div>
                    </dl>
                  </div>

                  <div className="rounded-xl border border-white/[0.08] p-5 text-[15px] leading-relaxed text-white/40">
                    <ShieldCheck size={16} className="mb-2 text-gold/70" />
                    Payment is verified by our team against your UTR. A booking is confirmed only after verification — this protects both you and the restaurant.
                  </div>
                </div>

                <div className="rounded-xl border border-white/[0.08] bg-black/30 p-6 text-center">
                  {!booking ? (
                    <>
                      <p className="text-[15px] uppercase tracking-[0.2em] text-gold">Pay by UPI</p>
                      <p className="mt-3 font-display text-2xl text-pearl">Scan or open your UPI app</p>
                      <div className="mx-auto mt-6 max-w-[260px] rounded-xl bg-white p-4">
                        {previewUpi ? (
                          <Image src={previewUpi.qrDataUrl} alt="UPI payment QR preview" width={260} height={260} unoptimized className="h-auto w-full" />
                        ) : (
                          <div className="aspect-square w-full animate-pulse bg-[repeating-linear-gradient(45deg,#eee,#eee_8px,#ddd_8px,#ddd_16px)]" />
                        )}
                        <p className="mt-3 text-[15px] text-ink/50">{previewUpi ? "Preview QR · exact amount" : "Generating your QR…"}</p>
                      </div>
                      <p className="mt-6 text-sm text-white/50">UPI ID <span className="text-gold">{previewUpi?.upiId ?? settings?.upiId}</span></p>
                      <button onClick={submitBooking} disabled={loading} className="gold-button mt-8 w-full">
                        {loading ? "Securing your table…" : `Confirm booking · ₹${availability?.price ?? 0}`}
                      </button>
                    </>
                  ) : (
                    <>
                      <p className="text-[15px] uppercase tracking-[0.2em] text-gold">Advance · ₹{upi?.amount}</p>
                      <div className="mx-auto mt-5 w-full max-w-[240px] overflow-hidden rounded-xl bg-white p-3">
                        {upi && <Image src={upi.qrDataUrl} alt="UPI payment QR code" width={240} height={240} unoptimized className="h-auto w-full" />}
                      </div>
                      <p className="mt-5 text-xs text-white/45">Pay to <span className="text-gold">{upi?.upiId}</span></p>
                      <div className="mt-5 flex items-center justify-center gap-2">
                        <a href={upi?.uri} className="gold-button"><Sparkles size={14} /> Open UPI App</a>
                        <button onClick={() => copy(upi?.upiId ?? "")} className="ghost-button !px-4">{copied ? <Check size={14} /> : <Copy size={14} />}</button>
                      </div>
                      <div className="mt-8 border-t border-white/10 pt-6 text-left">
                        <label className="field-label">After payment, enter the UTR / reference</label>
                        <input className="field" placeholder="e.g. 412345678901" value={utr} onChange={(e) => setUtr(e.target.value)} />
                        <button onClick={submitUtr} disabled={loading || booking.payments.some((p) => p.utr)} className="gold-button mt-4 w-full">
                          {booking.payments.some((p) => p.utr) ? "UTR submitted · awaiting verification" : "Submit Payment Details"}
                        </button>
                        <a
                          href={whatsappMessage(`Hello ZISTEA, I have submitted payment for booking ${booking.booking_ref}.`)}
                          target="_blank" rel="noreferrer"
                          className="mt-4 flex items-center justify-center gap-2 text-xs text-white/45 hover:text-gold"
                        >
                          <MessageCircle size={13} /> Need help? Message us
                        </a>
                      </div>
                      <button onClick={() => setStep(4)} className="mt-5 text-[15px] uppercase tracking-[0.16em] text-white/40 hover:text-gold">
                        View confirmation →
                      </button>
                    </>
                  )}
                </div>
              </div>
              {!booking && (
                <div className="mt-8 flex justify-start">
                  <button onClick={() => setStep(2)} className="ghost-button"><ArrowLeft size={14} /> Back</button>
                </div>
              )}
            </div>
          )}

          {/* STEP 5 */}
          {step === 4 && booking && (
            <div className="text-center">
              <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-gold/50 bg-gold/10 text-gold">
                <Check size={28} />
              </motion.div>
              <StepHeading number="05" title="Your table is yours" subtitle="Keep your Booking ID safe. You can retrieve your reservation any time from My Booking." />
              <div className="mx-auto mt-8 max-w-xl rounded-xl border border-gold/25 bg-gold/[0.04] p-8 text-left">
                <p className="text-[15px] uppercase tracking-[0.2em] text-white/40">Booking ID</p>
                <p className="mt-1 font-display text-4xl tracking-[0.1em] text-gold">{booking.booking_ref}</p>
                <div className="mt-6 grid gap-3 text-sm sm:grid-cols-2">
                  <Row label="Guest" value={booking.customer_name} />
                  <Row label="Table" value={booking.table_label} />
                  <Row label="Date" value={formatDisplayDate(booking.date)} />
                  <Row label="Arrival – Exit" value={`${formatDisplayTime(booking.arrival_time)} – ${formatDisplayTime(booking.exit_time)}`} />
                  <Row label="Advance" value={formatINR(booking.advance_amount)} />
                  <Row label="Payment" value={booking.payment_status.replace("_", " ")} />
                </div>
                <p className="mt-6 text-[15px] leading-relaxed text-white/40">
                  Status: <span className="text-gold">{booking.status.replace("_", " ")}</span>. WhatsApp confirmation is <span className="text-gold">scheduled</span> in this demo environment.
                </p>
              </div>
              <div className="mt-9 flex flex-wrap justify-center gap-3">
                <Link href="/my-booking" className="gold-button">Go to My Booking <ArrowRight size={14} /></Link>
                <Link href="/" className="ghost-button">Return Home</Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function StepHeading({ number, title, subtitle }: { number: string; title: string; subtitle: string }) {
  return (
    <div>
      <p className="text-[15px] uppercase tracking-[0.22em] text-gold">Step {number} / 05</p>
      <h2 className="mt-3 font-display text-3xl text-pearl sm:text-4xl">{title}</h2>
      <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-white/45">{subtitle}</p>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <dt className="text-white/40">{label}</dt>
      <dd className="text-right capitalize text-white/80">{value}</dd>
    </div>
  );
}
