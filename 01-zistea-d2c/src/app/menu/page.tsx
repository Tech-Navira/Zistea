import { Suspense } from "react";
import { Header } from "@/components/customer/Header";
import { Footer } from "@/components/customer/Footer";
import { MenuOrderClient } from "@/components/customer/MenuOrderClient";

export const metadata = {
  title: "Table Menu & Order | ZISTEA",
  description: "Scan table QR, browse Pure Veg ZISTEA menu, and punch your order directly.",
};

export default function MenuPage() {
  return (
    <>
      <Header />
      <main>
        <Suspense
          fallback={
            <div className="min-h-screen bg-ink pt-32 text-center text-sm text-white/60">
              Loading menu...
            </div>
          }
        >
          <MenuOrderClient />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
