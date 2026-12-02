"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowUpRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock3,
  MapPin,
  MessageCircle,
  Phone,
  X,
} from "lucide-react";
import { siteConfig, whatsappMessage } from "@/lib/site-config";

const reveal = {
  initial: { opacity: 0, y: 34 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-80px" },
  transition: { duration: 0.9, ease: [0.22, 1, 0.36, 1] as const },
};

export function Marquee() {
  const items = ["TASTE BEYOND TIME", "KAKADEV · KANPUR", "FIVE TABLES · INTIMATE DINING", "CRAFTED EXPERIENCES"];
  return (
    <div className="relative overflow-hidden border-y border-white/[0.07] bg-ink py-4">
      <div className="marquee-track">
        {[0, 1].map((copy) => (
          <div key={copy} className="flex shrink-0 items-center gap-10 pr-10">
            {items.map((item) => (
              <span
                key={item}
                className="flex items-center gap-10 whitespace-nowrap text-[15px] uppercase tracking-[0.32em] text-white/40"
              >
                {item}
                <span className="text-gold/60">✦</span>
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 01 — OUR STORY                                                      */
/* ------------------------------------------------------------------ */

export function AboutSection() {
  return (
    <section id="about" className="paper-section relative overflow-hidden py-24 sm:py-32 lg:py-40">
      <div className="container-x">
        <motion.div {...reveal} className="max-w-3xl">
          <p className="eyebrow">01 — Our Story</p>
          <div className="mt-6 gold-rule" />
          <h2 className="section-title mt-8">
            A quiet kind of <span className="gold-text italic">extraordinary.</span>
          </h2>
        </motion.div>

        <div className="mt-12 grid gap-10 lg:mt-16 lg:grid-cols-12 lg:gap-16">
          <motion.figure {...reveal} className="lg:col-span-7">
            <div className="frame-img relative aspect-[4/3] w-full">
              <Image
                src="/images/zistea/story.webp"
                alt="The ZISTEA dining room — cream tones, warm walnut wood and soft lighting over a quiet table"
                fill
                sizes="(max-width: 1024px) 100vw, 58vw"
                className="object-cover"
              />
            </div>
            <figcaption className="mt-4 flex items-center justify-between text-[15px] uppercase tracking-[0.2em] text-ink/45">
              <span>The Room</span>
              <span>Kakadev, Kanpur</span>
            </figcaption>
          </motion.figure>

          <motion.div {...reveal} transition={{ ...reveal.transition, delay: 0.15 }} className="lg:col-span-5">
            <p className="text-lg leading-relaxed text-ink/75 sm:text-xl">
              ZISTEA was conceived as a pause in the noise — an intimate dining room in Kakadev where
              light, texture and flavour are composed with the same care.
            </p>
            <p className="mt-6 text-[15px] leading-[1.9] text-ink/60 sm:text-base">
              With only five tables, every guest is given space, time and attention. Each reservation
              is arranged for two, the lights stay low and the music stays back. Our kitchen draws
              from Indian traditions and contemporary craft, while our service moves with a quiet
              rhythm. Nothing is hurried. Nothing is ordinary.
            </p>

            <div className="mt-10 grid grid-cols-3 gap-4 border-t border-ink/15 pt-8">
              {[
                { value: "05", label: "Tables" },
                { value: "07", label: "Days ahead" },
                { value: "90", label: "Minutes, minimum" },
              ].map((stat) => (
                <div key={stat.label}>
                  <p className="font-display text-4xl text-ink sm:text-5xl">{stat.value}</p>
                  <p className="mt-2 text-[15px] uppercase tracking-[0.16em] text-ink/50">{stat.label}</p>
                </div>
              ))}
            </div>

            <div className="warm-specs mt-10">
              {[
                ["Room", "Five tables, Kakadev"],
                ["Arrival grace", "Thirty minutes"],
                ["Advance window", "Seven days ahead"],
              ].map(([label, value]) => (
                <div key={label}>
                  <span className="text-ink/55">{label}</span>
                  <span className="font-medium text-ink/80">{value}</span>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 02 — THE EXPERIENCE                                                 */
/* ------------------------------------------------------------------ */

const experiences = [
  {
    index: "01",
    title: "The Atmosphere",
    kicker: "Light, held low",
    text: "Warm amber light, brushed gold and deep charcoal. A room designed to disappear around your conversation — nothing louder than the person across from you.",
    image: "/images/zistea/atmosphere.webp",
    alt: "A dark, intimate dining room lit only by candlelight on each table",
  },
  {
    index: "02",
    title: "The Table",
    kicker: "Set with intention",
    text: "Porcelain, linen, polished cutlery and glassware caught in candlelight. Every reservation is a couple's experience — unhurried, private and dressed for the evening.",
    image: "/images/zistea/table.webp",
    alt: "A premium table setting with porcelain, linen, cutlery, glassware and candlelight",
  },
  {
    index: "03",
    title: "The Craft",
    kicker: "Composed on the plate",
    text: "Seasonal menus, precise technique and ingredients chosen for the way they make you feel. Every plate leaves the kitchen as a small piece of editorial detail.",
    image: "/images/zistea/craft.webp",
    alt: "Close-up of a plated course being finished with sauce, shot in dark editorial style",
  },
];

export function ExperienceSection() {
  return (
    <section id="experience" className="relative overflow-hidden bg-warm-ink py-24 sm:py-32 lg:py-40">
      <div className="container-x relative">
        <motion.div {...reveal} className="max-w-2xl">
          <p className="eyebrow">02 — The Experience</p>
          <div className="mt-6 gold-rule" />
          <h2 className="section-title mt-8 text-pearl">
            Designed to be <span className="gold-text italic">felt.</span>
          </h2>
          <p className="mt-6 max-w-xl text-[16px] leading-[1.9] text-white/70 sm:text-[17px]">
            From the first step inside to the final course, the ZISTEA experience is a study in
            restraint and warmth — cinematic without spectacle.
          </p>
        </motion.div>

        <div className="mt-14 flex flex-col gap-16 sm:mt-20 sm:gap-24 lg:gap-28">
          {experiences.map((item, i) => (
            <motion.article
              key={item.title}
              {...reveal}
              className={`grid items-center gap-8 lg:grid-cols-12 lg:gap-14 ${
                i % 2 === 1 ? "lg:[direction:rtl]" : ""
              }`}
            >
              <div className="frame-img relative aspect-[4/3] w-full lg:col-span-7 lg:aspect-[3/2] lg:[direction:ltr]">
                <Image
                  src={item.image}
                  alt={item.alt}
                  fill
                  sizes="(max-width: 1024px) 100vw, 58vw"
                  className="object-cover"
                />
              </div>
              <div className="lg:col-span-5 lg:[direction:ltr]">
                <div className="flex items-center gap-4">
                  <span className="font-display text-3xl text-gold/70">{item.index}</span>
                  <span className="h-px w-10 bg-gold/40" />
                  <span className="text-[15px] uppercase tracking-[0.2em] text-white/60">
                    {item.kicker}
                  </span>
                </div>
                <h3 className="mt-6 font-display text-[clamp(2rem,4.5vw,3.4rem)] font-light leading-tight text-pearl">
                  {item.title}
                </h3>
                <p className="mt-5 max-w-md text-[16px] leading-[1.9] text-white/70 sm:text-[17px]">
                  {item.text}
                </p>
                {i === 0 && (
                  <Link
                    href="/reserve"
                    className="mt-8 inline-flex items-center gap-2 text-[15px] uppercase tracking-[0.18em] text-gold transition-all duration-300 hover:gap-3"
                  >
                    Reserve Your Table <ArrowUpRight size={13} />
                  </Link>
                )}
              </div>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 03 — PRICING                                                        */
/* ------------------------------------------------------------------ */

const pricingRows = [
  { duration: 90, price: 300, note: "The essential ZISTEA experience" },
  { duration: 120, price: 450, note: "Two hours, unhurried" },
  { duration: 150, price: 600, note: "For long conversations" },
  { duration: 180, price: 750, note: "The full evening" },
];

export function PricingSection() {
  return (
    <section id="pricing" className="paper-section py-24 sm:py-32 lg:py-40">
      <div className="container-x">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
          <motion.div {...reveal}>
            <p className="eyebrow">03 — Pricing</p>
            <div className="mt-6 gold-rule" />
            <h2 className="section-title mt-8">
              Time, beautifully <span className="gold-text italic">spent.</span>
            </h2>
          </motion.div>
          <motion.p {...reveal} className="max-w-md text-[16px] leading-relaxed text-ink/70">
            Transparent pricing by the half hour. Your online payment is an advance towards the
            experience; the balance is settled at the table.
          </motion.p>
        </div>

        <motion.div {...reveal} className="mt-12 border-t border-ink/20 sm:mt-16">
          {pricingRows.map((row) => (
            <div
              key={row.duration}
              className="group flex flex-wrap items-baseline justify-between gap-x-6 gap-y-3 border-b border-ink/15 py-7 transition-colors duration-300 hover:bg-ink/[0.03] sm:py-8"
            >
              <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1">
                <span className="font-display text-3xl font-light text-ink sm:text-4xl">
                  {row.duration}
                  <span className="ml-2 text-base tracking-[0.14em] text-ink/50 sm:text-lg">MIN</span>
                </span>
                <span className="text-sm text-ink/55">{row.note}</span>
              </div>
              <div className="flex items-center gap-6">
                <span className="font-display text-4xl font-light text-ink sm:text-5xl">
                  ₹{row.price}
                </span>
                <Link
                  href="/reserve"
                  className="hidden items-center gap-2 text-[15px] uppercase tracking-[0.18em] text-[#7a5c2c] transition-all duration-300 group-hover:gap-3 sm:inline-flex"
                >
                  Reserve <ArrowUpRight size={13} />
                </Link>
              </div>
            </div>
          ))}
        </motion.div>

        <motion.div {...reveal} className="mt-10 grid gap-8 sm:grid-cols-3">
          {[
            {
              title: "Advance payment",
              text: "The amount shown above is paid online when you reserve. It counts towards your final bill.",
            },
            {
              title: "Balance at the table",
              text: "Any remaining amount, and time beyond 180 minutes, is settled with us before you leave.",
            },
            {
              title: "Additional time",
              text: "₹150 for every 30 minutes beyond 90 minutes, calculated automatically before you pay.",
            },
          ].map((item) => (
            <div key={item.title} className="border-t border-ink/20 pt-5">
              <h3 className="text-[15px] uppercase tracking-[0.18em] text-[#7a5c2c]">{item.title}</h3>
              <p className="mt-3 text-[16px] leading-relaxed text-ink/70">{item.text}</p>
            </div>
          ))}
        </motion.div>

        <motion.p {...reveal} className="mt-10 text-center text-[15px] leading-relaxed text-ink/50">
          Reservations open up to 7 days ahead and close 60 minutes before arrival, with a 30-minute
          arrival grace period. Every booking is held for two guests.
        </motion.p>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 04 — GALLERY                                                        */
/* ------------------------------------------------------------------ */

const gallery = [
  {
    src: "/images/zistea/gallery-01.webp",
    alt: "A warm, lamp-lit dining room with draped curtains and set tables",
    caption: "The Dining Room",
    w: 1400,
    h: 2100,
    span: "col-span-2 lg:col-span-6 lg:row-span-2",
  },
  {
    src: "/images/zistea/gallery-02.webp",
    alt: "Crystal glassware catching amber light beside a candle",
    caption: "Evening Light",
    w: 1400,
    h: 2100,
    span: "col-span-1 lg:col-span-6",
  },
  {
    src: "/images/zistea/gallery-03.webp",
    alt: "A table set with linen, cutlery and wine glasses after dark",
    caption: "The Setting",
    w: 1400,
    h: 1750,
    span: "col-span-1 lg:col-span-6",
  },
  {
    src: "/images/zistea/gallery-04.webp",
    alt: "A plated course presented on dark ceramic",
    caption: "From the Kitchen",
    w: 1400,
    h: 2100,
    span: "col-span-1 lg:col-span-4",
  },
  {
    src: "/images/zistea/gallery-05.webp",
    alt: "Interior architecture of the restaurant with warm wood and greenery",
    caption: "The Room",
    w: 1400,
    h: 1867,
    span: "col-span-1 lg:col-span-4",
  },
  {
    src: "/images/zistea/gallery-06.webp",
    alt: "Amber pendant lights glowing above the dining room",
    caption: "Amber Glow",
    w: 1400,
    h: 2100,
    span: "col-span-2 lg:col-span-4",
  },
];

export function GallerySection() {
  const [active, setActive] = useState<number | null>(null);
  const touchX = useRef<number | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (active === null) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setActive(null);
      if (event.key === "ArrowRight") setActive((i) => (i === null ? i : (i + 1) % gallery.length));
      if (event.key === "ArrowLeft")
        setActive((i) => (i === null ? i : (i - 1 + gallery.length) % gallery.length));
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [active]);

  const item = active === null ? null : gallery[active];

  return (
    <section id="gallery" className="bg-ink py-24 sm:py-32 lg:py-40">
      <div className="container-x">
        <motion.div {...reveal} className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="eyebrow">04 — Gallery</p>
            <div className="mt-6 gold-rule" />
            <h2 className="section-title mt-8 text-pearl">
              A room worth <span className="gold-text italic">remembering.</span>
            </h2>
          </div>
          <p className="max-w-sm text-[15px] leading-relaxed text-white/50">
            Light, linen and late hours — a few frames from the ZISTEA room. Select any image to
            view it full screen.
          </p>
        </motion.div>

        <div className="mt-12 grid auto-rows-[62vw] grid-cols-2 gap-3 sm:auto-rows-[46vw] lg:auto-rows-[30vw] lg:grid-cols-12 lg:gap-4">
          {gallery.map((shot, index) => (
            <motion.button
              key={shot.src}
              {...reveal}
              transition={{ ...reveal.transition, delay: (index % 3) * 0.08 }}
              onClick={() => setActive(index)}
              className={`frame-img group relative overflow-hidden border border-white/[0.07] text-left ${shot.span}`}
              aria-label={`Open image ${index + 1} of ${gallery.length}: ${shot.caption}`}
            >
              <Image
                src={shot.src}
                alt={shot.alt}
                fill
                sizes="(max-width: 1024px) 50vw, 33vw"
                className="object-cover"
                loading={index < 2 ? "eager" : "lazy"}
              />
              <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent opacity-70 transition-opacity duration-500 group-hover:opacity-95" />
              <span className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between px-4 pb-4 text-[15px] uppercase tracking-[0.2em] text-white/85">
                {shot.caption}
                <ArrowUpRight
                  size={14}
                  className="translate-y-1 text-gold opacity-0 transition-all duration-500 group-hover:translate-y-0 group-hover:opacity-100"
                />
              </span>
            </motion.button>
          ))}
        </div>
      </div>

      {item && (
        <div
          className="lightbox-backdrop fixed inset-0 z-[70] flex flex-col items-center justify-center px-4 py-6"
          role="dialog"
          aria-modal="true"
          aria-label={`${item.caption} — image viewer`}
          onClick={() => setActive(null)}
          onTouchStart={(event) => {
            touchX.current = event.touches[0].clientX;
          }}
          onTouchEnd={(event) => {
            if (touchX.current === null) return;
            const delta = event.changedTouches[0].clientX - touchX.current;
            if (Math.abs(delta) > 60) {
              setActive((i) =>
                i === null
                  ? i
                  : (i + (delta < 0 ? 1 : -1) + gallery.length) % gallery.length,
              );
            }
            touchX.current = null;
          }}
        >
          <div className="mb-4 flex w-full max-w-[1400px] items-center justify-between text-[15px] uppercase tracking-[0.24em] text-white/60">
            <span>
              {item.caption} — {String((active ?? 0) + 1).padStart(2, "0")} / {String(gallery.length).padStart(2, "0")}
            </span>
            <button
              ref={closeRef}
              onClick={() => setActive(null)}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-white/25 text-pearl transition hover:border-gold hover:text-gold"
              aria-label="Close image viewer"
            >
              <X size={18} />
            </button>
          </div>

          <div
            className="relative flex flex-1 items-center justify-center"
            onClick={(event) => event.stopPropagation()}
          >
            <Image
              src={item.src}
              alt={item.alt}
              width={item.w}
              height={item.h}
              priority
              className="lightbox-img h-auto w-auto"
            />
          </div>

          <div className="mt-4 flex w-full max-w-[1400px] items-center justify-between">
            <button
              onClick={(event) => {
                event.stopPropagation();
                setActive((i) => (i === null ? i : (i - 1 + gallery.length) % gallery.length));
              }}
              className="flex h-12 w-12 items-center justify-center rounded-full border border-white/25 text-pearl transition hover:border-gold hover:text-gold"
              aria-label="Previous image"
            >
              <ChevronLeft size={20} />
            </button>
            <p className="hidden text-[15px] uppercase tracking-[0.24em] text-white/40 sm:block">
              Use ← → keys or swipe
            </p>
            <button
              onClick={(event) => {
                event.stopPropagation();
                setActive((i) => (i === null ? i : (i + 1) % gallery.length));
              }}
              className="flex h-12 w-12 items-center justify-center rounded-full border border-white/25 text-pearl transition hover:border-gold hover:text-gold"
              aria-label="Next image"
            >
              <ChevronRight size={20} />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 05 — FAQs                                                           */
/* ------------------------------------------------------------------ */

const faqs = [
  {
    q: "How do I reserve a table?",
    a: "Choose a date, arrival time and duration on the Reservation page, select one of our five tables, and complete the advance payment. Your booking is confirmed once the payment is verified.",
  },
  {
    q: "Is there a guest count to select?",
    a: "No. Every ZISTEA reservation is automatically treated as a couple booking, so there is no need to tell us how many guests are joining.",
  },
  {
    q: "How far in advance can I book?",
    a: "Online reservations are open up to 7 days in advance. For same-day or last-minute booking, please call or message us on WhatsApp.",
  },
  {
    q: "When does online booking close?",
    a: "Online booking closes 60 minutes before arrival. We keep a 30-minute arrival grace period, after which the table may be released.",
  },
  {
    q: "How is the advance calculated?",
    a: "90 minutes costs ₹300. Every additional 30 minutes costs ₹150 — 120 minutes is ₹450, 150 minutes is ₹600 and 180 minutes is ₹750. The price is shown before you pay.",
  },
  {
    q: "Can I cancel or reschedule?",
    a: "Yes. Open My Booking with your Booking ID and mobile number to review or cancel. Refunds follow our cancellation policy; our team can also assist on WhatsApp.",
  },
  {
    q: "How will I receive my confirmation?",
    a: "A booking confirmation is recorded and a WhatsApp notification is scheduled. In this demo environment notifications are shown as Scheduled rather than sent automatically.",
  },
];

export function FaqSection() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section id="faqs" className="paper-section py-24 sm:py-32 lg:py-40">
      <div className="container-x grid gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
        <motion.div {...reveal}>
          <p className="eyebrow">05 — FAQs</p>
          <div className="mt-6 gold-rule" />
          <h2 className="section-title mt-8">
            Good questions, <span className="gold-text italic">answered.</span>
          </h2>
          <p className="mt-6 text-[16px] leading-relaxed text-ink/70">Still curious? Our team is a message away.</p>
          <a
            href={whatsappMessage("Hello ZISTEA, I have a question about a reservation.")}
            target="_blank"
            rel="noreferrer"
            className="ghost-button mt-8"
          >
            <MessageCircle size={14} /> WhatsApp Us
          </a>
        </motion.div>

        <div className="divide-y divide-ink/12 border-y border-ink/12">
          {faqs.map((faq, index) => (
            <motion.div key={faq.q} {...reveal} transition={{ ...reveal.transition, delay: index * 0.05 }}>
              <button
                onClick={() => setOpen(open === index ? null : index)}
                className="flex w-full items-center justify-between gap-6 py-6 text-left"
                aria-expanded={open === index}
              >
                <span className="font-display text-lg text-ink sm:text-2xl">{faq.q}</span>
                <ChevronDown
                  size={18}
                  className={`shrink-0 text-[#7a5c2c] transition-transform duration-300 ${
                    open === index ? "rotate-180" : ""
                  }`}
                />
              </button>
              <div
                className={`grid transition-all duration-500 ease-out ${
                  open === index ? "grid-rows-[1fr] pb-6" : "grid-rows-[0fr]"
                }`}
              >
                <p className="overflow-hidden text-[15px] leading-relaxed text-ink/65">{faq.a}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 06 — CONTACT                                                        */
/* ------------------------------------------------------------------ */

const mapsSearch = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
  "ZISTEA Kakadev Kanpur Uttar Pradesh India",
)}`;
const mapsDirections = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
  "ZISTEA, Kakadev, Kanpur, Uttar Pradesh, India",
)}`;

export function ContactSection() {
  return (
    <section id="contact" className="relative overflow-hidden bg-warm-ink-2 py-24 sm:py-32 lg:py-40">
      <div className="container-x">
        <motion.div {...reveal} className="max-w-2xl">
          <p className="eyebrow">06 — Contact</p>
          <div className="mt-6 gold-rule" />
          <h2 className="section-title mt-8 text-pearl">
            Find us in <span className="gold-text italic">Kakadev.</span>
          </h2>
        </motion.div>

        <div className="mt-12 grid gap-10 lg:mt-16 lg:grid-cols-12 lg:gap-16">
          <motion.div {...reveal} className="lg:col-span-6">
            <div className="frame-img relative aspect-[3/2] w-full">
              <Image
                src="/images/zistea/contact.webp"
                alt="The entrance of ZISTEA at dusk, warm light spilling from the doorway"
                fill
                sizes="(max-width: 1024px) 100vw, 48vw"
                className="object-cover"
              />
            </div>
          </motion.div>

          <motion.div {...reveal} transition={{ ...reveal.transition, delay: 0.15 }} className="lg:col-span-6">
            <dl className="border-t border-white/10">
              {[
                { icon: MapPin, label: "Address", value: siteConfig.address, href: mapsDirections },
                { icon: Phone, label: "Phone", value: siteConfig.phone, href: `tel:${siteConfig.phone.replace(/\s/g, "")}` },
                { icon: Clock3, label: "Hours", value: "11:00 AM – 11:00 PM, daily" },
              ].map((row) => (
                <div key={row.label} className="flex items-start gap-4 border-b border-white/10 py-5">
                  <row.icon size={17} className="mt-1 shrink-0 text-gold" strokeWidth={1.4} />
                  <div>
                    <dt className="text-[15px] uppercase tracking-[0.22em] text-white/45">{row.label}</dt>
                    <dd className="mt-1.5 text-sm text-white/75 sm:text-base">
                      {row.href ? (
                        <a href={row.href} target="_blank" rel="noreferrer" className="transition hover:text-gold">
                          {row.value}
                        </a>
                      ) : (
                        row.value
                      )}
                    </dd>
                  </div>
                </div>
              ))}
            </dl>

            <div className="mt-8 flex flex-wrap gap-3">
              <a href={`tel:${siteConfig.phone.replace(/\s/g, "")}`} className="gold-button">
                <Phone size={14} /> Call
              </a>
              <a
                href={whatsappMessage("Hello ZISTEA, I would like to reserve a table.")}
                target="_blank"
                rel="noreferrer"
                className="ghost-button"
              >
                <MessageCircle size={14} /> WhatsApp
              </a>
              <a href={mapsDirections} target="_blank" rel="noreferrer" className="ghost-button">
                <MapPin size={14} /> Get Directions
              </a>
              <a href={mapsSearch} target="_blank" rel="noreferrer" className="ghost-button">
                Google Maps
              </a>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* CLOSING CTA                                                         */
/* ------------------------------------------------------------------ */

export function ClosingCTA() {
  return (
    <section className="paper-section relative overflow-hidden py-24 text-center sm:py-32 lg:py-40">
      <div className="container-x relative">
        <motion.div {...reveal}>
          <p className="eyebrow">Your table awaits</p>
          <h2 className="mx-auto mt-8 max-w-3xl font-display text-[clamp(2.4rem,6vw,5rem)] font-light leading-[1.05] text-ink">
            Some evenings deserve to be <span className="gold-text italic">remembered.</span>
          </h2>
          <p className="mx-auto mt-6 max-w-md text-[16px] leading-relaxed text-ink/70">
            Five tables. Ninety minutes or more. An evening that belongs to you.
          </p>
          <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link href="/reserve" className="gold-button w-full sm:w-auto">
              Reserve Your Table <ArrowUpRight size={15} />
            </Link>
            <Link href="/my-booking" className="ghost-button w-full sm:w-auto">
              Manage a Booking
            </Link>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
