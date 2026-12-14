import { ArrowRightIcon, CheckIcon } from "@/components/shared/icons";

const plans = [
  {
    name: "Starter",
    price: "$19",
    period: "/month",
    tagline: "For new landlords",
    features: [
      "1 property listing",
      "Google Maps pin for each property",
      "Basic search on public listings",
      "Email support",
    ],
    cta: "Start free trial",
    featured: false,
  },
  {
    name: "Growth",
    price: "$49",
    period: "/month",
    tagline: "Most popular",
    features: [
      "Up to 10 property listings",
      "Custom map pins, color-coded by type",
      "Search & filters for tenants",
      "Priority support",
    ],
    cta: "Start free trial",
    featured: true,
  },
  {
    name: "Elite",
    price: "$129",
    period: "/month",
    tagline: "For growing portfolios",
    features: [
      "Unlimited property listings",
      "Full analytics and export",
      "API access",
      "Dedicated support manager",
    ],
    cta: "Start free trial",
    featured: false,
  },
];

export default function Plans() {
  return (
    <section id="plans" className="scroll-mt-20 bg-slate-50 px-6 py-24">
      <div className="mx-auto max-w-6xl">
        <div className="rise mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-indigo-600">Simple, cheap plans</p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">Transparent, affordable pricing</h2>
          <p className="mt-4 text-lg text-slate-600">Pick a plan, list your properties, and start getting tenants. Upgrade or cancel anytime.</p>
        </div>
        <div className="mt-14 grid gap-6 lg:grid-cols-3">
          {plans.map((p) => (
            <div
              key={p.name}
              className={`relative flex flex-col rounded-2xl border p-8 ${
                p.featured
                  ? "border-indigo-500 shadow-xl shadow-indigo-100"
                  : "border-slate-200 bg-white shadow-sm"
              }`}
            >
              {p.featured && (
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-indigo-600 px-3 py-1 text-xs font-semibold text-white">
                  Most popular
                </span>
              )}
              <h3 className="text-lg font-semibold text-slate-900">{p.name}</h3>
              <p className="mt-1 text-sm text-slate-500">{p.tagline}</p>
              <p className="mt-5">
                <span className="text-4xl font-bold tracking-tight text-slate-900">{p.price}</span>
                <span className="text-slate-500">{p.period}</span>
              </p>
              <ul className="mt-6 flex-1 space-y-3">
                {p.features.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-sm text-slate-700">
                    <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                    {f}
                  </li>
                ))}
              </ul>
              <a
                href="#map"
                className={`mt-8 inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold transition-colors ${
                  p.featured
                    ? "bg-indigo-600 text-white hover:bg-indigo-700"
                    : "border border-slate-300 text-slate-900 hover:bg-slate-50"
                }`}
              >
                {p.cta}
                <ArrowRightIcon className="h-4 w-4" />
              </a>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
