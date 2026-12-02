"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { prefersReducedMotion, scrollState } from "./scroll-state";
import type { SceneQuality } from "./Scene3D";

const Scene3D = dynamic(() => import("./Scene3D"), { ssr: false });

function StaticHero() {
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

export function Hero() {
  const [quality, setQuality] = useState<SceneQuality | null>(null);
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    // Reduced motion always gets the lightweight composition. Everyone else
    // gets WebGL — phones simply use a cheaper quality tier.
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
      const total = section.offsetHeight - window.innerHeight;
      scrollState.hero = total > 0 ? Math.min(1, Math.max(0, -rect.top / total)) : 0;
      scrollState.page = Math.min(1, window.scrollY / (document.body.scrollHeight - window.innerHeight || 1));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <section ref={sectionRef} id="home" className="relative h-[100svh] min-h-[620px] w-full overflow-hidden">
      {quality ? <Scene3D quality={quality} /> : <StaticHero />}
      <div className="hero-vignette pointer-events-none absolute inset-0 z-10" />
      <div className="pointer-events-none absolute inset-0 z-10">
        <div className="absolute left-0 top-[28%] h-px w-full bg-gradient-to-r from-transparent via-gold/20 to-transparent" />
        <div className="absolute left-0 bottom-[26%] h-px w-full bg-gradient-to-r from-transparent via-gold/10 to-transparent" />
      </div>

      <div className="container-x relative z-20 flex h-full flex-col items-center justify-center text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.1, delay: 0.2 }}
          className="mb-6 flex items-center gap-4"
        >
          <span className="h-px w-10 bg-gold/60" />
          <span className="text-[15px] uppercase tracking-luxe text-gold sm:text-xs">Café &amp; Restaurant · Kanpur</span>
          <span className="h-px w-10 bg-gold/60" />
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 40, filter: "blur(12px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{ duration: 1.6, delay: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="font-display text-[clamp(4.5rem,17vw,15rem)] font-light leading-[0.82] tracking-[0.08em] text-pearl drop-shadow-[0_6px_40px_rgba(0,0,0,0.8)]"
        >
          ZISTEA
        </motion.h1>

        <motion.div
          initial={{ scaleX: 0, opacity: 0 }}
          animate={{ scaleX: 1, opacity: 1 }}
          transition={{ duration: 1.4, delay: 1.1 }}
          className="mt-6 h-px w-40 bg-gradient-to-r from-transparent via-gold to-transparent sm:w-64"
        />

        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.2, delay: 1.35 }}
          className="mt-7 font-display text-2xl italic tracking-[0.22em] text-gold/90 sm:text-4xl"
        >
          Taste Beyond Time
        </motion.p>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1.4, delay: 1.75 }}
          className="mt-7 max-w-md text-[15px] leading-relaxed text-white/55 sm:text-base"
        >
          An immersive dining sanctuary in the heart of Kakadev — where every detail is composed,
          and every moment lingers.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 2.05 }}
          className="mt-10 flex flex-wrap items-center justify-center gap-3"
        >
          <Link href="/reserve" className="gold-button">
            Reserve a Table <ArrowUpRight size={15} />
          </Link>
          <Link href="#experience" className="ghost-button">
            Explore the Experience
          </Link>
        </motion.div>
      </div>

      <motion.a
        href="#about"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 2.4, duration: 1 }}
        className="absolute bottom-7 left-1/2 z-20 -translate-x-1/2 text-white/45 transition hover:text-gold"
        aria-label="Scroll to explore"
      >
        <ArrowDown size={18} className="animate-bounce" />
      </motion.a>
    </section>
  );
}
