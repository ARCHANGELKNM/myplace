import { CheckIcon, ClipboardListIcon, DollarSignIcon, MapPinIcon, PiggyBankIcon } from "@/components/shared/icons";

const features = [
  {
    icon: DollarSignIcon,
    title: "Transparent pricing",
    text: "See exactly what you pay. Flat monthly plans, no hidden fees, no surprise charges.",
  },
  {
    icon: PiggyBankIcon,
    title: "Cheap plans",
    text: "Plans start at $19/month. More property listings, fewer dollars.",
  },
  {
    icon: MapPinIcon,
    title: "Google Maps integration",
    text: "Every property is pinned on the map automatically. Tenants can locate it in seconds.",
  },
  {
    icon: ClipboardListIcon,
    title: "Property info tools",
    text: "Add address, rent, beds and baths, and photos for each vacant property in one dashboard.",
  },
];

export default function Features() {
  return (
    <section id="features" className="scroll-mt-20 bg-slate-50 px-6 py-24">
      <div className="mx-auto max-w-6xl">
        <div className="rise mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-indigo-600">Why Nestora</p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">Everything you need to list vacant properties</h2>
          <p className="mt-4 text-lg text-slate-600">
            Built for landlords who want fewer headaches and tenants who can find properties on the map.
          </p>
        </div>
        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((f) => (
            <div key={f.title} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <f.icon className="h-5 w-5" />
              </span>
              <h3 className="mt-4 text-lg font-semibold text-slate-900">{f.title}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">{f.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
