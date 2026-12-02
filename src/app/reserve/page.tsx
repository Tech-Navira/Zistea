import type { Metadata } from "next";
import { Header } from "@/components/customer/Header";
import { Footer } from "@/components/customer/Footer";
import { ReservationWizard } from "@/components/customer/ReservationWizard";

export const metadata: Metadata = {
  title: "Reserve a Table",
  description: "Reserve your table at ZISTEA, Kakadev, Kanpur. Choose your date, time, duration and table.",
};

export default function ReservePage() {
  return (
    <main className="relative min-h-screen bg-ink">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,rgba(184,154,103,0.07),transparent_55%)]" />
      <Header />
      <ReservationWizard />
      <Footer />
    </main>
  );
}
