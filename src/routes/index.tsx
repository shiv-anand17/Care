import { createFileRoute } from "@tanstack/react-router";
import { CtaBanner } from "@/components/landing/CtaBanner";
import { Features } from "@/components/landing/Features";
import { Footer } from "@/components/landing/Footer";
import { Hero } from "@/components/landing/Hero";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { Navbar } from "@/components/landing/Navbar";
import { Privacy } from "@/components/landing/Privacy";
import { Sides } from "@/components/landing/Sides";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: pageMeta(
      "MediSphere — Your health records, always with you",
      "Find nearby doctors, book appointments and keep every prescription in one secure place. No more paper slips.",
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
        <Features />
        <HowItWorks />
        <Privacy />
        <Sides />
        <CtaBanner />
      </main>
      <Footer />
    </div>
  );
}
