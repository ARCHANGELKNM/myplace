"use client";

import { useState } from "react";
import Nav from "@/components/pages/home/Nav";
import Hero from "@/components/pages/home/Hero";
import Features from "@/components/pages/home/Features";
import HowItWorks from "@/components/pages/home/HowItWorks";
import Plans from "@/components/pages/home/Plans";
import MapSection from "@/components/pages/home/MapSection";
import Footer from "@/components/pages/home/Footer";
import PermissionDialog from "@/components/shared/PermissionDialog";

export default function Home() {
  const [permissionsOpen, setPermissionsOpen] = useState(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("nestora-permissions-granted") !== "1";
    }
    return false;
  });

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
      <PermissionDialog open={permissionsOpen} onClose={() => setPermissionsOpen(false)} />
    </div>
  );
}
