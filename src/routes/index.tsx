import { createFileRoute } from "@tanstack/react-router";
import { About } from "@/components/landing/About";
import { CtaBanner } from "@/components/landing/CtaBanner";
import { Features } from "@/components/landing/Features";
import { Footer } from "@/components/landing/Footer";
import { Hero } from "@/components/landing/Hero";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { Navbar } from "@/components/landing/Navbar";
import { Privacy } from "@/components/landing/Privacy";
import { Portals } from "@/components/landing/Portals";
import { brand } from "@/lib/brand";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: pageMeta(
      "Care — Your Health. Your Records. Your Care.",
      brand.description,
    ),
  }),
  component: LandingPage,
});

function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main>
        <Hero />
        <About />
        <Features />
        <HowItWorks />
        <Privacy />
        <Portals />
        <CtaBanner />
      </main>
      <Footer />
    </div>
  );
}
