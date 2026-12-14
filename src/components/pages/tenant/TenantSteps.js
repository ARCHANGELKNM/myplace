import Link from "next/link";
import { ArrowRightIcon, CalendarIcon, HeartIcon, MapPinIcon } from "@/components/shared/icons";

const steps = [
  {
    icon: MapPinIcon,
    title: "Browse & locate",
    text: "Search by city, rent and bedrooms, and see vacant properties near you on the map — sorted by distance, with exact addresses.",
  },
  {
    icon: HeartIcon,
    title: "Shortlist favourites",
    text: "Tap the heart to save homes to your shortlist, then compare them side by side before you book.",
  },
  {
    icon: CalendarIcon,
    title: "Book a viewing",
    text: "Pick a date and time on the property page. The landlord confirms — no phone tag, no hidden fees.",
  },
];

export default function TenantSteps() {
  return (
    <section id="tenant-steps" className="bg-white px-6 py-24">
      <div className="mx-auto max-w-6xl">
        <div className="rise mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-indigo-600">
            For tenants
          </p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            From browsing to viewing in three steps
          </h2>
          <p className="mt-4 text-lg text-slate-600">
            Exact addresses upfront, vacant homes near you sorted by distance, and viewings booked in minutes.
          </p>
        </div>
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {steps.map((s, i) => (
            <div key={s.title} className="rounded-2xl border border-slate-200 p-8">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <s.icon className="h-5 w-5" />
              </span>
              <h3 className="mt-5 text-lg font-semibold text-slate-900">
                <span className="mr-2 text-indigo-600">{i + 1}.</span>
                {s.title}
              </h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">{s.text}</p>
            </div>
          ))}
        </div>
        <div className="mt-10 text-center">
          <Link
            href="/tenant"
            className="inline-flex items-center gap-2 rounded-full bg-indigo-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-indigo-700"
          >
            Browse vacant homes near you
            <ArrowRightIcon className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
