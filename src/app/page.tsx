import { Header } from "@/components/customer/Header";
import { Footer } from "@/components/customer/Footer";
import { CinematicHome } from "@/components/cinematic/CinematicHome";
import {
  AboutSection,
  ClosingCTA,
  ContactSection,
  ExperienceSection,
  FaqSection,
  GallerySection,
  Marquee,
  PricingSection,
} from "@/components/customer/Sections";

export default function HomePage() {
  return (
    <main className="relative bg-ink">
      <Header />
      <CinematicHome />
      <Marquee />
      <AboutSection />
      <ExperienceSection />
      <PricingSection />
      <GallerySection />
      <FaqSection />
      <ContactSection />
      <ClosingCTA />
      <Footer />
    </main>
  );
}
