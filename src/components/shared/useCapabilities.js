"use client";

import { useEffect, useState } from "react";

const EVENT = "nestora-roles-change";
const ROLE_COOKIE = "nestora-user-roles";

function readRoles() {
  if (typeof document === "undefined") return { tenant: true, landlord: true };
  const match = document.cookie.match(new RegExp(`(?:^|; )${ROLE_COOKIE}=([^;]*)`));
  if (!match?.[1]) return { tenant: true, landlord: true };
  try {
    const parsed = JSON.parse(decodeURIComponent(match[1]));
    if (!Array.isArray(parsed)) return { tenant: true, landlord: true };
    if (parsed.length === 0) return { tenant: true, landlord: true };
    return {
      tenant: parsed.includes("tenant") || parsed.length === 0,
      landlord: parsed.includes("landlord") || parsed.length === 0,
    };
  } catch {
    return { tenant: true, landlord: true };
  }
}

/**
 * Client-side capabilities. Every user is tenant + landlord by default; the cookie can only
 * narrow that. Kept in sync with the server copy in src/lib/auth.js.
 */
export function useCapabilities() {
  const [roles, setRoles] = useState({ tenant: true, landlord: true });

  useEffect(() => {
    const update = () => setRoles(readRoles());
    update();
    window.addEventListener(EVENT, update);
    window.addEventListener("storage", update);
    return () => {
      window.removeEventListener(EVENT, update);
      window.removeEventListener("storage", update);
    };
  }, []);

  return {
    ...roles,
    keys: Object.keys(roles).filter((k) => roles[k]),
    hasLandlord: roles.landlord,
  };
}
