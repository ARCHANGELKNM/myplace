import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import LandlordDashboard from "@/components/LandlordDashboard";

export const metadata = {
  title: "Landlord dashboard — Nestora",
  description:
    "Manage your vacant properties: add listings, see rent and vacancy at a glance.",
};

export default function DashboardPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white font-sans text-slate-900">
      <Nav />
      <main className="flex-1">
        <LandlordDashboard />
      </main>
      <Footer />
    </div>
  );
}
