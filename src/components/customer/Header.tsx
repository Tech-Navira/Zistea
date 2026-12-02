"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";

const links = [
  { href: "/#experience", label: "Experience" },
  { href: "/#about", label: "Our Story" },
  { href: "/#pricing", label: "Pricing" },
  { href: "/#gallery", label: "Gallery" },
  { href: "/#contact", label: "Contact" },
];

export function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [open, setOpen] = useState(false);
  const lastY = useRef(0);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 40);
      setHidden(y > 240 && y > lastY.current && !open);
      lastY.current = y;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${
        hidden && !open ? "-translate-y-full" : "translate-y-0"
      } ${
        scrolled || open
          ? "border-b border-white/[0.07] bg-ink/90 backdrop-blur-xl"
          : "border-b border-transparent bg-gradient-to-b from-black/45 to-transparent"
      }`}
    >
      <div className="container-x flex h-[68px] items-center justify-between sm:h-[76px]">
        <Link href="/" className="group flex items-baseline gap-2.5" aria-label="ZISTEA — home">
          <span className="font-display text-[22px] tracking-[0.28em] text-pearl transition-colors duration-300 group-hover:text-gold sm:text-[26px]">
            ZISTEA
          </span>
          <span className="hidden text-[10px] uppercase tracking-[0.3em] text-gold/80 sm:inline">
            Taste Beyond Time
          </span>
        </Link>

        <nav className="hidden items-center gap-9 lg:flex" aria-label="Primary">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="relative text-[13px] uppercase tracking-[0.18em] text-white/75 transition-colors duration-300 hover:text-gold after:absolute after:-bottom-1.5 after:left-0 after:h-px after:w-0 after:bg-gold after:transition-all after:duration-300 hover:after:w-full"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-6 lg:flex">
          <Link
            href="/my-booking"
            className="text-[13px] uppercase tracking-[0.18em] text-white/70 transition-colors hover:text-gold"
          >
            My Booking
          </Link>
          <Link
            href="/reserve"
            className="rounded-full border border-gold/70 px-6 py-2.5 text-[13px] font-semibold uppercase tracking-[0.18em] text-gold transition-all duration-300 hover:bg-gold hover:text-ink"
          >
            Reserve Your Table
          </Link>
        </div>

        <button
          ref={buttonRef}
          onClick={() => setOpen((value) => !value)}
          className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 text-pearl transition-colors duration-300 hover:border-gold hover:text-gold lg:hidden"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          aria-controls="mobile-menu"
        >
          <span className="relative block h-3.5 w-5">
            <span
              className={`absolute left-0 block h-px w-5 bg-current transition-all duration-300 ${
                open ? "top-1.5 rotate-45" : "top-0"
              }`}
            />
            <span
              className={`absolute left-0 block h-px w-5 bg-current transition-all duration-300 ${
                open ? "top-1.5 -rotate-45" : "top-3"
              }`}
            />
          </span>
        </button>
      </div>

      <div
        id="mobile-menu"
        className={`overflow-hidden border-t border-white/[0.07] bg-ink/97 backdrop-blur-xl transition-[max-height,opacity] duration-500 ease-out lg:hidden ${
          open ? "max-h-[560px] opacity-100" : "max-h-0 opacity-0"
        }`}
        aria-hidden={!open}
      >
        <nav className="container-x flex flex-col pb-8 pt-3" aria-label="Mobile">
          {links.map((link, index) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setOpen(false)}
              tabIndex={open ? 0 : -1}
              className="border-b border-white/[0.06] py-4 font-display text-[26px] tracking-wide text-pearl transition-colors duration-300 hover:text-gold"
              style={{ transitionDelay: `${index * 40}ms` }}
            >
              <span className="mr-3 font-sans text-[15px] tracking-[0.2em] text-gold/70">
                0{index + 1}
              </span>
              {link.label}
            </Link>
          ))}
          <Link
            href="/my-booking"
            onClick={() => setOpen(false)}
            tabIndex={open ? 0 : -1}
            className="border-b border-white/[0.06] py-4 font-display text-[26px] text-pearl transition-colors duration-300 hover:text-gold"
          >
            <span className="mr-3 font-sans text-[15px] tracking-[0.2em] text-gold/70">06</span>
            My Booking
          </Link>
          <div className="mt-6 flex flex-col gap-3">
            <Link
              href="/reserve"
              onClick={() => setOpen(false)}
              tabIndex={open ? 0 : -1}
              className="gold-button w-full"
            >
              Reserve Your Table
            </Link>
            <a
              href="tel:+918299587094"
              tabIndex={open ? 0 : -1}
              className="ghost-button w-full"
            >
              Call +91 82995 87094
            </a>
          </div>
        </nav>
      </div>
    </header>
  );
}
