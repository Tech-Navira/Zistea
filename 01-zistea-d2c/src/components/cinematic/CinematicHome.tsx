"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowUpRight } from "lucide-react";

/**
 * Cinematic full-screen hero — dark olive room, amber candlelight.
 * Image is local (public/images/zistea/hero.webp) and preloaded for LCP.
 */
export function CinematicHome() {
  return (
    <section
      id="home"
      className="relative h-[100svh] min-h-[600px] w-full overflow-hidden bg-ink sm:min-h-[680px]"
    >
      <Image
        src="/images/zistea/hero.webp"
        alt="The ZISTEA dining room at night — dark olive walls, warm amber lighting and a candlelit table set for the evening"
        fill
        priority
        sizes="100vw"
        quality={72}
        className="object-cover object-[62%_center] motion-safe:animate-hero-zoom sm:object-[center_45%]"
      />
      <div className="hero-vignette pointer-events-none absolute inset-0" aria-hidden="true" />

      <div className="pointer-events-none absolute inset-0 hidden lg:block" aria-hidden="true">
        <span className="absolute left-6 top-1/2 -translate-y-1/2 text-[13px] uppercase tracking-[0.38em] text-white/30 [writing-mode:vertical-rl]">
          Est. Kakadev · Five tables only
        </span>
        <span className="absolute right-6 top-1/2 -translate-y-1/2 text-[13px] uppercase tracking-[0.38em] text-white/30 [writing-mode:vertical-rl]">
          11:00 — 23:00 · Daily
        </span>
      </div>

      <div className="container-x relative z-10 flex h-full flex-col justify-end pb-28 sm:pb-32 lg:pb-36">
        <div className="max-w-3xl">
          <p className="fade-in-up text-[16px] font-medium uppercase tracking-[0.3em] text-gold-soft sm:text-[20px]" style={{ animationDelay: "0.15s" }}>
            Kakadev · Kanpur
          </p>

          <h1
            className="fade-in-up mt-5 font-display text-[clamp(3.6rem,15vw,9.5rem)] font-light leading-[0.9] tracking-[0.06em] text-pearl"
            style={{ animationDelay: "0.3s" }}
          >
            ZISTEA
          </h1>

          <p
            className="fade-in-up mt-4 font-display text-[clamp(1.6rem,5.5vw,3rem)] font-light italic leading-tight text-gold"
            style={{ animationDelay: "0.45s" }}
          >
            Taste Beyond Time.
          </p>

          <p
            className="fade-in-up mt-5 max-w-md text-[17px] leading-relaxed text-white/75 sm:text-[18px]"
            style={{ animationDelay: "0.6s" }}
          >
            A private table. An evening that belongs to you.
          </p>

          <div
            className="fade-in-up mt-9 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:gap-4"
            style={{ animationDelay: "0.75s" }}
          >
            <Link href="/reserve" className="gold-button w-full sm:w-auto">
              Reserve Your Table <ArrowUpRight size={15} />
            </Link>
            <Link href="#experience" className="ghost-button w-full sm:w-auto">
              Discover the Experience
            </Link>
          </div>
        </div>
      </div>

      <a
        href="#about"
        className="fade-in-up absolute bottom-6 left-1/2 z-10 hidden -translate-x-1/2 flex-col items-center gap-2 text-white/45 transition-colors hover:text-gold sm:flex"
        style={{ animationDelay: "1.1s" }}
        aria-label="Scroll to our story"
      >
        <span className="text-[13px] uppercase tracking-[0.3em]">Scroll</span>
        <ArrowDown size={16} className="animate-bounce" />
      </a>
    </section>
  );
}
