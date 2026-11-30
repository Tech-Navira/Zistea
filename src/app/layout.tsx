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

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: {
    default: "ZISTEA — Taste Beyond Time | Premium Dining in Kanpur",
    template: "%s | ZISTEA",
  },
  description:
    "ZISTEA is a premium café and restaurant in Kakadev, Kanpur. Reserve your table for an unforgettable dining experience — taste beyond time.",
  keywords: ["ZISTEA", "restaurant Kanpur", "cafe Kakadev", "table reservation Kanpur", "luxury dining Kanpur"],
  openGraph: {
    title: "ZISTEA — Taste Beyond Time",
    description: "A cinematic dining experience in Kakadev, Kanpur. Reserve your table.",
    type: "website",
    locale: "en_IN",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#080808",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable}`}>
      <body className="grain">
        <SmoothScroll />
        {children}
      </body>
    </html>
  );
}
