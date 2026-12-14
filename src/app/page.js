import Nav from "@/components/pages/home/Nav";
import Hero from "@/components/pages/home/Hero";
import Features from "@/components/pages/home/Features";
import HowItWorks from "@/components/pages/home/HowItWorks";
import Plans from "@/components/pages/home/Plans";
import MapSection from "@/components/pages/home/MapSection";
import Footer from "@/components/pages/home/Footer";

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col bg-white font-sans text-slate-900">
      <Nav />
      <main className="flex-1">
        <Hero />
        <Features />
        <HowItWorks />
        <Plans />
        <MapSection />
      </main>
      <Footer />
    </div>
  );
}
