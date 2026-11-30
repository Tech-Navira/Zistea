"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { prefersReducedMotion, scrollState } from "./scroll-state";
import type { SceneQuality } from "./Scene3D";

const Scene3D = dynamic(() => import("./Scene3D"), { ssr: false });

function StaticCinematic() {
  return (
    <div className="absolute inset-0 overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_40%,#2a2010_0%,#11100c_42%,#080808_78%)]" />
      <div className="absolute left-1/2 top-[42%] h-[38vh] w-[70vw] -translate-x-1/2 rounded-[50%] bg-[radial-gradient(ellipse,rgba(212,175,55,0.20),transparent_65%)] blur-3xl" />
      <div className="absolute bottom-[14%] left-1/2 h-24 w-[46vw] -translate-x-1/2 rounded-[50%] border border-gold/25 bg-gold/[0.06] blur-md" />
      <div className="shimmer-line left-0 top-[32%]" />
      <div className="shimmer-line left-0 top-[58%]" style={{ animationDelay: "1.2s" }} />
    </div>
  );
}

const beats = [
  {
    kicker: "Kakadev · Kanpur",
    line1: "Taste",
    line2: "Beyond Time",
    body: "Five tables in the heart of Kanpur. An evening with nowhere else to be.",
    cta: true,
  },
  {
    kicker: "01 — The Room",
    line1: "Five tables.",
    line2: "No rush.",
    body: "Every reservation is arranged for two. The lights stay low, the music stays back, and the table is yours for as long as you booked it.",
  },
  {
    kicker: "02 — The Detail",
    line1: "The light",
    line2: "stays low.",
    body: "Warm glass, brushed gold and a candle on the table. Nothing louder than the conversation across from you.",
  },
  {
    kicker: "03 — The Invitation",
    line1: "Your table",
    line2: "is waiting.",
    body: "Choose a date, an hour and a table. We will take care of the rest.",
    cta: true,
  },
];

export function CinematicHome() {
  const sectionRef = useRef<HTMLElement>(null);
  const [quality, setQuality] = useState<SceneQuality | null>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const narrow = window.matchMedia("(max-width: 767px)").matches;
    const nav = navigator as Navigator & { deviceMemory?: number; hardwareConcurrency?: number };
    const constrained = (nav.deviceMemory ?? 8) <= 2 || (nav.hardwareConcurrency ?? 8) <= 2;
    setQuality(narrow || constrained ? "low" : "high");
  }, []);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const onScroll = () => {
      const rect = section.getBoundingClientRect();
      const length = section.offsetHeight - window.innerHeight;
      const value = length > 0 ? Math.min(1, Math.max(0, -rect.top / length)) : 0;
      scrollState.hero = value;
      scrollState.page = Math.min(1, window.scrollY / (document.body.scrollHeight - window.innerHeight || 1));
      setProgress(value);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const active = progress < 0.27 ? 0 : progress < 0.53 ? 1 : progress < 0.78 ? 2 : 3;
  const counter = String(Math.round(progress * 412)).padStart(4, "0");

  return (
    <section ref={sectionRef} id="home" className="relative h-[420svh] min-h-[2400px]">
      <div className="sticky top-0 h-svh overflow-hidden">
        {quality ? <Scene3D quality={quality} /> : <StaticCinematic />}
        <div className="hero-vignette pointer-events-none absolute inset-0 z-10" />
        <div className="pointer-events-none absolute inset-0 z-10 bg-[radial-gradient(ellipse_at_50%_35%,rgba(201,138,62,0.10),transparent_60%)]" />

        <div className="pointer-events-none absolute inset-0 z-10">
          <span className="absolute left-5 top-1/2 hidden -translate-y-1/2 text-[9px] uppercase tracking-[0.38em] text-white/25 [writing-mode:vertical-rl] lg:block">
            Est. in Kanpur · Five tables only
          </span>
          <div className="absolute right-5 top-24 hidden flex-col items-end gap-2 text-right lg:flex">
            <p className="text-[9px] uppercase tracking-[0.3em] text-white/35">Chapter</p>
            <p className="font-display text-5xl text-gold">{String(active + 1).padStart(2, "0")}<span className="text-white/25"> / 04</span></p>
            <div className="mt-2 h-24 w-px bg-white/10">
              <div className="w-px bg-gold transition-all duration-200" style={{ height: `${progress * 100}%` }} />
            </div>
            <p className="mt-2 font-mono text-[11px] tracking-[0.2em] text-white/35">{counter}</p>
          </div>
        </div>

        <div className="container-x relative z-20 flex h-full flex-col justify-end pb-24 sm:pb-28">
          {beats.map((beat, index) => (
            <div
              key={beat.kicker}
              className={`absolute inset-x-0 bottom-24 sm:bottom-28 transition-all duration-700 [transition-timing-function:cubic-bezier(.2,.7,.2,1)] ${
                active === index ? "pointer-events-auto translate-y-0 opacity-100" : "pointer-events-none translate-y-8 opacity-0"
              }`}
              aria-hidden={active !== index}
            >
              <p className="eyebrow mb-5">{beat.kicker}</p>
              <h1 className={`${index === 0 ? "text-[clamp(4.5rem,16vw,14rem)]" : "text-[clamp(3.4rem,11vw,10rem)]"} font-display font-light leading-[0.84] tracking-[0.04em] text-[#f7f1e2] drop-shadow-[0_6px_40px_rgba(0,0,0,0.85)]`}>
                {beat.line1}<br />
                <span className="gold-text italic">{beat.line2}</span>
              </h1>
              <p className="mt-7 max-w-xl text-sm leading-relaxed text-white/55 sm:text-base">{beat.body}</p>
              {beat.cta && (
                <div className="mt-8 flex flex-wrap gap-3">
                  <Link href="/reserve" className="gold-button">Reserve a Table <ArrowUpRight size={15} /></Link>
                  <Link href="#about" className="ghost-button">Explore ZISTEA</Link>
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="absolute bottom-6 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center gap-2 text-white/40 transition-opacity duration-500" style={{ opacity: progress > 0.04 ? 0 : 1 }}>
          <span className="text-[9px] uppercase tracking-[0.3em]">Scroll</span>
          <ArrowDown size={16} className="animate-bounce" />
        </div>
      </div>
    </section>
  );
}
