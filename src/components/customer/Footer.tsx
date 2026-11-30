import Link from "next/link";
import { MapPin, Phone, Clock, ArrowUpRight } from "lucide-react";
import { siteConfig } from "@/lib/site-config";

export function Footer() {
  return (
    <footer className="relative border-t border-white/[0.07] bg-[#070707] pb-10 pt-20">
      <div className="container-x">
        <div className="grid gap-12 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <h3 className="font-display text-4xl tracking-[0.18em] text-[#f7f1e2]">ZISTEA</h3>
            <p className="mt-3 font-display text-xl italic text-gold/80">Taste Beyond Time</p>
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-white/45">
              A cinematic dining destination in Kakadev, Kanpur. Crafted for conversations that deserve to linger.
            </p>
          </div>
          <FooterColumn title="Explore">
            <Link href="/#about">About</Link>
            <Link href="/#experience">Experience</Link>
            <Link href="/reserve">Reservation</Link>
            <Link href="/#gallery">Gallery</Link>
          </FooterColumn>
          <FooterColumn title="Guest">
            <Link href="/my-booking">My Booking</Link>
            <Link href="/#pricing">Pricing</Link>
            <Link href="/#faqs">FAQs</Link>
            <Link href="/#contact">Contact</Link>
          </FooterColumn>
          <div>
            <h4 className="mb-5 text-[11px] uppercase tracking-[0.2em] text-gold">Visit Us</h4>
            <div className="space-y-4 text-sm text-white/50">
              <p className="flex gap-3"><MapPin size={15} className="mt-0.5 shrink-0 text-gold/70" /> Kakadev, Kanpur, Uttar Pradesh, India</p>
              <a href={`tel:${siteConfig.phone.replace(/\s/g, "")}`} className="flex gap-3 transition hover:text-gold">
                <Phone size={15} className="mt-0.5 shrink-0 text-gold/70" /> {siteConfig.phone}
              </a>
              <p className="flex gap-3"><Clock size={15} className="mt-0.5 shrink-0 text-gold/70" /> {siteConfig.hours}</p>
            </div>
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-4 border-t border-white/[0.06] pt-7 text-[11px] uppercase tracking-[0.14em] text-white/30 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} ZISTEA. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <Link href="/admin" className="transition hover:text-gold">Owner Portal <ArrowUpRight size={11} className="inline" /></Link>
            <Link href="/staff" className="transition hover:text-gold">Staff Portal <ArrowUpRight size={11} className="inline" /></Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h4 className="mb-5 text-[11px] uppercase tracking-[0.2em] text-gold">{title}</h4>
      <div className="grid gap-3 text-sm text-white/50 [&>a]:transition [&>a:hover]:text-gold">{children}</div>
    </div>
  );
}
