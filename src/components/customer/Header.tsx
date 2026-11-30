"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";

const links = [
  { href: "/#about", label: "About" },
  { href: "/#experience", label: "Experience" },
  { href: "/#pricing", label: "Pricing" },
  { href: "/#gallery", label: "Gallery" },
  { href: "/#faqs", label: "FAQs" },
  { href: "/#contact", label: "Contact" },
];

export function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [open, setOpen] = useState(false);
  const lastY = useRef(0);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 40);
      setHidden(y > 220 && y > lastY.current && !open);
      lastY.current = y;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [open]);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${
        hidden ? "-translate-y-full" : "translate-y-0"
      } ${scrolled ? "border-b border-white/[0.06] bg-ink/85 backdrop-blur-xl" : "bg-transparent"}`}
    >
      <div className="container-x flex h-[72px] items-center justify-between">
        <Link href="/" className="group flex items-baseline gap-2">
          <span className="font-display text-2xl tracking-[0.22em] text-[#f7f1e2] transition group-hover:text-gold sm:text-[26px]">
            ZISTEA
          </span>
        </Link>

        <nav className="hidden items-center gap-8 lg:flex">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-[11px] uppercase tracking-[0.18em] text-white/60 transition-colors hover:text-gold"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-6 lg:flex">
          <Link href="/my-booking" className="text-[11px] uppercase tracking-[0.18em] text-white/60 transition hover:text-gold">
            My Booking
          </Link>
          <Link href="/reserve" className="rounded-full border border-gold/60 px-5 py-2.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-gold transition hover:bg-gold hover:text-ink">
            Reserve
          </Link>
        </div>

        <button
          onClick={() => setOpen((value) => !value)}
          className="text-white/80 lg:hidden"
          aria-label={open ? "Close menu" : "Open menu"}
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {open && (
        <div className="border-t border-white/[0.06] bg-ink/95 px-5 pb-7 pt-4 backdrop-blur-xl lg:hidden">
          <div className="grid gap-1">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="border-b border-white/[0.05] py-3 text-sm uppercase tracking-[0.16em] text-white/70"
              >
                {link.label}
              </Link>
            ))}
            <Link href="/my-booking" onClick={() => setOpen(false)} className="py-3 text-sm uppercase tracking-[0.16em] text-white/70">
              My Booking
            </Link>
          </div>
          <Link href="/reserve" onClick={() => setOpen(false)} className="gold-button mt-6 w-full">
            Reserve a Table
          </Link>
        </div>
      )}
    </header>
  );
}
