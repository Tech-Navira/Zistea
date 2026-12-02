import type { Metadata } from "next";
import { Header } from "@/components/customer/Header";
import { Footer } from "@/components/customer/Footer";
import { MyBooking } from "@/components/customer/MyBooking";

export const metadata: Metadata = {
  title: "My Booking",
  description: "Retrieve your ZISTEA reservation using your Booking ID and mobile number.",
};

export default function MyBookingPage() {
  return (
    <main className="relative min-h-screen bg-ink">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,rgba(184,154,103,0.07),transparent_55%)]" />
      <Header />
      <MyBooking />
      <Footer />
    </main>
  );
}
