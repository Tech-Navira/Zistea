import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Manrope } from "next/font/google";
import "./globals.css";
import { SmoothScroll } from "@/components/cinematic/SmoothScroll";

const display = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-display",
  display: "swap",
});

const sans = Manrope({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "ZISTEA — Taste Beyond Time | Intimate Fine Dining in Kanpur",
    template: "%s | ZISTEA",
  },
  description:
    "ZISTEA is an intimate five-table dining room in Kakadev, Kanpur. Reserve your table for an unhurried evening of warm light, quiet luxury and thoughtful cooking — taste beyond time.",
  keywords: [
    "ZISTEA",
    "restaurant Kanpur",
    "cafe Kakadev",
    "table reservation Kanpur",
    "luxury dining Kanpur",
    "fine dining Kanpur",
    "couple dining Kanpur",
  ],
  alternates: { canonical: "/" },
  openGraph: {
    title: "ZISTEA — Taste Beyond Time",
    description:
      "A private table. An evening that belongs to you. Intimate five-table dining in Kakadev, Kanpur.",
    url: "/",
    siteName: "ZISTEA",
    type: "website",
    locale: "en_IN",
    images: [{ url: "/images/zistea/hero.webp", width: 2400, height: 1576, alt: "The ZISTEA dining room at night" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "ZISTEA — Taste Beyond Time",
    description: "Intimate five-table dining in Kakadev, Kanpur. Reserve your table.",
    images: ["/images/zistea/hero.webp"],
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#10120F",
  width: "device-width",
  initialScale: 1,
};

const restaurantJsonLd = {
  "@context": "https://schema.org",
  "@type": "Restaurant",
  name: "ZISTEA",
  description: "Intimate five-table dining room in Kakadev, Kanpur. Taste Beyond Time.",
  url: siteUrl,
  image: `${siteUrl}/images/zistea/hero.webp`,
  telephone: "+918299587094",
  priceRange: "₹300–₹750",
  address: {
    "@type": "PostalAddress",
    streetAddress: "Kakadev",
    addressLocality: "Kanpur",
    addressRegion: "Uttar Pradesh",
    addressCountry: "IN",
  },
  openingHoursSpecification: [
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
      opens: "11:00",
      closes: "23:00",
    },
  ],
  acceptsReservations: true,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable}`}>
      <body className="grain">
        <SmoothScroll />
        {children}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(restaurantJsonLd) }}
        />
      </body>
    </html>
  );
}
