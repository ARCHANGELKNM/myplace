"use client";

import Link from "next/link";
import { useKindeBrowserClient } from "@kinde-oss/kinde-auth-nextjs";
import { RegisterLink } from "@kinde-oss/kinde-auth-nextjs/components";
import { ArrowRightIcon } from "@/components/shared/icons";
import { useCapabilities } from "@/components/shared/useCapabilities";

export default function PlanCta({ featured, label }) {
  const { isLoading, isAuthenticated } = useKindeBrowserClient();
  const className = `mt-8 inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold transition-colors ${
    featured
      ? "bg-indigo-600 text-white hover:bg-indigo-700"
      : "border border-slate-300 text-slate-900 hover:bg-slate-50"
  }`;

  if (isLoading) {
    return (
      <span aria-hidden="true" className={`${className} animate-pulse`}>
        <span className="h-4 w-28 rounded bg-current opacity-20" />
      </span>
    );
  }

  if (isAuthenticated) {
    return (
      <Link
        href="/landlord/dashboard"
        className={className}
      >
        {label}
        <ArrowRightIcon className="h-4 w-4" />
      </Link>
    );
  }

  return (
    <RegisterLink postLoginRedirectURL="/landlord/dashboard" className={className}>
      {label}
      <ArrowRightIcon className="h-4 w-4" />
    </RegisterLink>
  );
}
