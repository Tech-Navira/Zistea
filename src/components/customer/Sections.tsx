"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowUpRight, ChevronDown, MapPin, MessageCircle, Phone, Sparkles, Clock3, Gem, Wine } from "lucide-react";
import { siteConfig, whatsappMessage } from "@/lib/site-config";
import { SectionScene } from "@/components/cinematic/SectionScene";

const reveal = {
  initial: { opacity: 0, y: 34 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-80px" },
  transition: { duration: 0.9, ease: [0.22, 1, 0.36, 1] as const },
};

export function Marquee() {
  const items = ["TASTE BEYOND TIME", "KAKADEV · KANPUR", "FIVE TABLES · INTIMATE DINING", "CRAFTED EXPERIENCES"];
  return (
    <div className="relative overflow-hidden border-y border-white/[0.06] bg-[#0b0b0b] py-5">
      <div className="marquee-track">
        {[0, 1].map((copy) => (
          <div key={copy} className="flex shrink-0 items-center gap-10 pr-10">
            {items.map((item) => (
              <span key={item} className="flex items-center gap-10 whitespace-nowrap text-[10px] uppercase tracking-[0.32em] text-white/35">
                {item}<span className="text-gold/50">✦</span>
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function AboutSection() {
  return (
    <section id="about" className="paper-section relative overflow-hidden py-28 sm:py-40">
      <div className="pointer-events-none absolute -left-40 top-0 h-[520px] w-[520px] rounded-full bg-amber/[0.07] blur-[120px]" />
      <div className="container-x relative grid gap-14 lg:grid-cols-[0.9fr_1.1fr] lg:gap-24">
        <motion.div {...reveal}>
          <p className="eyebrow">01 — The Story</p>
          <div className="mt-6 gold-rule" />
          <h2 className="section-title mt-8 text-[#f7f1e2]">
            A quiet kind of <span className="gold-text italic">extraordinary.</span>
          </h2>
        </motion.div>
        <motion.div {...reveal} transition={{ ...reveal.transition, delay: 0.15 }}>
          <p className="text-lg leading-relaxed text-white/60 sm:text-xl">
            ZISTEA was conceived as a pause in the noise — an intimate dining room in Kakadev where
            light, texture and flavour are composed with the same care.
          </p>
          <p className="mt-6 text-sm leading-[1.9] text-white/45 sm:text-base">
            With only five tables, every guest is given space, time and attention. Our kitchen draws
            from Indian traditions and contemporary craft, while our service moves with a quiet rhythm.
            Nothing is hurried. Nothing is ordinary.
          </p>
          <div className="mt-12 grid grid-cols-3 gap-6 border-t border-white/[0.08] pt-8">
            {[
              { value: "05", label: "Tables" },
              { value: "07", label: "Days ahead" },
              { value: "90", label: "Minutes, minimum" },
            ].map((stat) => (
              <div key={stat.label}>
                <p className="font-display text-4xl text-gold sm:text-5xl">{stat.value}</p>
                <p className="mt-2 text-[10px] uppercase tracking-[0.16em] text-white/40">{stat.label}</p>
              </div>
            ))}
          </div>

          <div className="warm-specs mt-10">
            {[
              ["Room", "Five tables, Kakadev"],
              ["Arrival grace", "Thirty minutes"],
              ["Advance window", "Seven days ahead"],
            ].map(([label, value]) => (
              <div key={label}><span className="opacity-55">{label}</span><span className="font-medium">{value}</span></div>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
}

export function ExperienceSection() {
  const cards = [
    { icon: Sparkles, title: "Ambience", text: "Warm low light, brushed gold and deep charcoal. A room designed to disappear around your conversation." },
    { icon: Wine, title: "The Table", text: "Every reservation is a couple's experience — unhurried, private and set with intention." },
    { icon: Gem, title: "Craft", text: "Seasonal menus, precise technique and ingredients chosen for the way they make you feel." },
  ];
  return (
    <section id="experience" className="relative overflow-hidden bg-[var(--warm-ink)] py-28 sm:py-40">
      <div data-parallax="0.12" className="pointer-events-none absolute -right-24 top-1/3 h-[600px] w-[600px] rounded-full border border-gold/[0.08]" />
      <div data-parallax="0.08" className="pointer-events-none absolute -right-10 top-[38%] h-[480px] w-[480px] rounded-full border border-gold/[0.06]" />
      <SectionScene className="left-auto right-0 top-0 w-[70%] opacity-45 lg:w-[48%]" />
      <div className="container-x relative">
        <motion.div {...reveal} className="max-w-2xl">
          <p className="eyebrow">02 — The Experience</p>
          <div className="mt-6 gold-rule" />
          <h2 className="section-title mt-8 text-[#f7f1e2]">Designed to be <span className="gold-text italic">felt.</span></h2>
          <p className="mt-6 text-sm leading-[1.9] text-white/50 sm:text-base">
            From the first step inside to the final course, the ZISTEA experience is a study in restraint
            and warmth — cinematic without spectacle.
          </p>
        </motion.div>
        <div className="mt-16 grid gap-5 md:grid-cols-3">
          {cards.map((card, index) => (
            <motion.div
              key={card.title}
              {...reveal}
              transition={{ ...reveal.transition, delay: index * 0.12 }}
              className="group glass-card p-8 transition duration-500 hover:border-gold/30 hover:bg-white/[0.055]"
            >
              <card.icon size={26} className="text-gold/80 transition group-hover:text-gold" strokeWidth={1.2} />
              <h3 className="mt-7 font-display text-3xl text-[#f7f1e2]">{card.title}</h3>
              <p className="mt-4 text-sm leading-relaxed text-white/45">{card.text}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

const pricingRows = [
  { duration: 90, price: 300, note: "The essential ZISTEA experience" },
  { duration: 120, price: 450, note: "Two hours, unhurried" },
  { duration: 150, price: 600, note: "For long conversations" },
  { duration: 180, price: 750, note: "The full evening" },
];

export function PricingSection() {
  return (
    <section id="pricing" className="py-28 sm:py-40">
      <div className="container-x">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
          <motion.div {...reveal}>
            <p className="eyebrow">03 — Pricing</p>
            <div className="mt-6 gold-rule" />
            <h2 className="section-title mt-8 text-[#f7f1e2]">Time, beautifully <span className="gold-text italic">spent.</span></h2>
          </motion.div>
          <motion.p {...reveal} className="max-w-md text-sm leading-relaxed text-white/45">
            Transparent pricing. Your payment is an advance towards the experience; the balance is settled at the table.
          </motion.p>
        </div>
        <div className="perspective-3d mt-16 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {pricingRows.map((row, index) => (
            <motion.div
              key={row.duration}
              {...reveal}
              transition={{ ...reveal.transition, delay: index * 0.1 }}
              className={`glass-card tilt-card relative overflow-hidden p-7 ${
                index === 1 ? "border-gold/40 bg-gold/[0.05]" : ""
              }`}
            >
              {index === 1 && <span className="absolute right-5 top-5 text-[9px] uppercase tracking-[0.2em] text-gold">Most chosen</span>}
              <p className="text-[11px] uppercase tracking-[0.18em] text-white/40">{row.duration} minutes</p>
              <p className="mt-6 font-display text-6xl text-[#f7f1e2]">₹{row.price}</p>
              <div className="my-6 h-px bg-white/[0.08]" />
              <p className="text-xs text-white/45">{row.note}</p>
              <Link href="/reserve" className="mt-7 inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.16em] text-gold transition hover:gap-3">
                Reserve <ArrowUpRight size={13} />
              </Link>
            </motion.div>
          ))}
        </div>
        <motion.p {...reveal} className="mt-8 text-center text-xs text-white/30">
          Additional time is charged at ₹150 for every 30 minutes beyond 90 minutes, calculated automatically.
        </motion.p>
      </div>
    </section>
  );
}

const gallery = [
  { label: "The Dining Room", art: "room" },
  { label: "At the Table", art: "table" },
  { label: "Evening Light", art: "light" },
  { label: "The Details", art: "detail" },
];

export function GallerySection() {
  return (
    <section id="gallery" className="bg-[var(--warm-ink-2)] py-28 sm:py-40">
      <div className="container-x">
        <motion.div {...reveal} className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="eyebrow">04 — Gallery</p>
            <div className="mt-6 gold-rule" />
            <h2 className="section-title mt-8 text-[#f7f1e2]">A room worth <span className="gold-text italic">remembering.</span></h2>
          </div>
          <p className="max-w-sm text-sm text-white/40">The ZISTEA room, rendered in light and shadow — no stock photography, only our own world.</p>
        </motion.div>
        <div className="perspective-3d mt-14 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {gallery.map((item, index) => (
            <motion.figure
              key={item.label}
              {...reveal}
              transition={{ ...reveal.transition, delay: index * 0.1 }}
              className={`tilt-card group relative overflow-hidden border border-white/[0.06] bg-[#0d0c0a] ${
                index % 3 === 0 ? "aspect-[3/4]" : "aspect-[4/5]"
              }`}
            >
              <GalleryArt kind={item.art} />
              <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 to-transparent px-4 pb-5 pt-12 text-[10px] uppercase tracking-[0.2em] text-white/75">
                {item.label}
              </figcaption>
            </motion.figure>
          ))}
        </div>
      </div>
    </section>
  );
}

function GalleryArt({ kind }: { kind: string }) {
  if (kind === "room") return (
    <div className="absolute inset-0">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_70%,#3a2c18_0%,#14110c_45%,#080808_100%)]" />
      <div className="absolute inset-0 opacity-40" style={{ backgroundImage: "repeating-linear-gradient(90deg,transparent 0 28px,rgba(212,175,55,0.16) 28px 29px)" }} />
      <div className="absolute bottom-0 left-1/2 h-16 w-2/3 -translate-x-1/2 rounded-[50%] bg-gold/10 blur-2xl" />
      <SectionScene className="opacity-50" />
    </div>
  );
  if (kind === "table") return (
    <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,#2c2314_0%,#0e0d0a_60%)]">
      <div className="absolute left-1/2 top-1/2 h-40 w-40 -translate-x-1/2 -translate-y-1/2 rounded-full border border-gold/35" />
      <div className="absolute left-1/2 top-1/2 h-24 w-24 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/10" />
      <div className="absolute left-1/2 top-[18%] h-20 w-px -translate-x-1/2 bg-gradient-to-b from-transparent via-gold/50 to-transparent" />
    </div>
  );
  if (kind === "light") return (
    <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_20%,rgba(255,190,110,0.35)_0%,transparent_55%),linear-gradient(#0a0908,#14100b)]">
      <div className="absolute left-1/2 top-[30%] h-40 w-24 -translate-x-1/2 rounded-[50%] bg-[radial-gradient(ellipse,rgba(255,179,71,0.35),transparent_70%)] blur-xl" />
      <div className="absolute left-1/2 top-[32%] h-10 w-1.5 -translate-x-1/2 rounded-full bg-[#efe6d2]" />
    </div>
  );
  return (
    <div className="absolute inset-0 bg-[linear-gradient(135deg,#17130d,#080808)]">
      <div className="absolute left-6 top-8 h-px w-24 bg-gold/60" />
      <div className="absolute left-6 top-16 h-px w-16 bg-gold/30" />
      <div className="absolute bottom-10 right-6 h-16 w-16 rounded-full border border-gold/30" />
      <div className="absolute bottom-10 right-6 h-6 w-6 rounded-full bg-gold/20 blur-md" />
    </div>
  );
}

const faqs = [
  { q: "How do I reserve a table?", a: "Choose a date, arrival time and duration on the Reservation page, select one of our five tables, and complete the advance payment. Your booking is confirmed once the payment is verified." },
  { q: "Is there a guest count to select?", a: "No. Every ZISTEA reservation is automatically treated as a couple booking, so there is no need to tell us how many guests are joining." },
  { q: "How far in advance can I book?", a: "Online reservations are open up to 7 days in advance. For same-day or last-minute booking, please call or message us on WhatsApp." },
  { q: "When does online booking close?", a: "Online booking closes 60 minutes before arrival. We keep a 30-minute arrival grace period, after which the table may be released." },
  { q: "How is the advance calculated?", a: "90 minutes costs ₹300. Every additional 30 minutes costs ₹150 — 120 minutes is ₹450, 150 minutes is ₹600 and 180 minutes is ₹750. The price is shown before you pay." },
  { q: "Can I cancel or reschedule?", a: "Yes. Open My Booking with your Booking ID and mobile number to review or cancel. Refunds follow our cancellation policy; our team can also assist on WhatsApp." },
  { q: "How will I receive my confirmation?", a: "A booking confirmation is recorded and a WhatsApp notification is scheduled. In this demo environment notifications are shown as Scheduled rather than sent automatically." },
];

export function FaqSection() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section id="faqs" className="py-28 sm:py-40">
      <div className="container-x grid gap-14 lg:grid-cols-[0.8fr_1.2fr] lg:gap-24">
        <motion.div {...reveal}>
          <p className="eyebrow">05 — FAQs</p>
          <div className="mt-6 gold-rule" />
          <h2 className="section-title mt-8 text-[#f7f1e2]">Good questions, <span className="gold-text italic"> answered.</span></h2>
          <p className="mt-6 text-sm leading-relaxed text-white/45">Still curious? Our team is a message away.</p>
          <a href={whatsappMessage("Hello ZISTEA, I have a question about a reservation.")} target="_blank" rel="noreferrer" className="ghost-button mt-8">
            <MessageCircle size={14} /> WhatsApp Us
          </a>
        </motion.div>
        <div className="divide-y divide-white/[0.07] border-y border-white/[0.07]">
          {faqs.map((faq, index) => (
            <motion.div key={faq.q} {...reveal} transition={{ ...reveal.transition, delay: index * 0.05 }}>
              <button
                onClick={() => setOpen(open === index ? null : index)}
                className="flex w-full items-center justify-between gap-6 py-6 text-left"
                aria-expanded={open === index}
              >
                <span className="font-display text-xl text-[#f7f1e2] sm:text-2xl">{faq.q}</span>
                <ChevronDown size={18} className={`shrink-0 text-gold transition-transform duration-300 ${open === index ? "rotate-180" : ""}`} />
              </button>
              <div className={`grid transition-all duration-500 ${open === index ? "grid-rows-[1fr] pb-6" : "grid-rows-[0fr]"}`}>
                <p className="overflow-hidden text-sm leading-relaxed text-white/50">{faq.a}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function ContactSection() {
  return (
    <section id="contact" className="paper-section relative overflow-hidden py-28 sm:py-40">
      <div className="container-x">
        <motion.div {...reveal} className="max-w-2xl">
          <p className="eyebrow">06 — Contact</p>
          <div className="mt-6 gold-rule" />
          <h2 className="section-title mt-8 text-[#f7f1e2]">Find us in <span className="gold-text italic">Kakadev.</span></h2>
        </motion.div>
        <div className="mt-14 grid gap-5 md:grid-cols-3">
          {[
            { icon: MapPin, title: "Visit", lines: [siteConfig.address, "Kanpur, Uttar Pradesh"] },
            { icon: Phone, title: "Call", lines: [siteConfig.phone, siteConfig.hours] },
            { icon: Clock3, title: "Hours", lines: ["Open daily", "11:00 AM – 11:00 PM"] },
          ].map((item, index) => (
            <motion.div key={item.title} {...reveal} transition={{ ...reveal.transition, delay: index * 0.1 }} className="glass-card p-7">
              <item.icon size={22} className="text-gold/80" strokeWidth={1.2} />
              <h3 className="mt-6 text-[11px] uppercase tracking-[0.2em] text-white/70">{item.title}</h3>
              {item.lines.map((line) => <p key={line} className="mt-3 text-sm text-white/45">{line}</p>)}
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function ClosingCTA() {
  return (
    <section className="relative overflow-hidden py-28 text-center sm:py-40">
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[420px] w-[720px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-gold/[0.07] blur-[120px]" />
      <SectionScene className="opacity-30" />
      <motion.div {...reveal} className="container-x relative">
        <p className="eyebrow">Your table awaits</p>
        <h2 className="mx-auto mt-8 max-w-3xl font-display text-5xl leading-[1.05] text-[#f7f1e2] sm:text-7xl">
          Some evenings deserve to be <span className="gold-text italic">remembered.</span>
        </h2>
        <Link href="/reserve" className="gold-button mt-12">
          Reserve Your Table <ArrowUpRight size={15} />
        </Link>
      </motion.div>
    </section>
  );
}
