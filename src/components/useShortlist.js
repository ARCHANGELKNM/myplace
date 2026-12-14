"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";

const KEY = "nestora-shortlist";
const EVENT = "nestora-shortlist-change";

function subscribe(callback) {
  window.addEventListener(EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

function getSnapshot() {
  try {
    return window.localStorage.getItem(KEY) || "[]";
  } catch {
    return "[]";
  }
}

function getServerSnapshot() {
  return "[]";
}

export function useShortlist() {
  const raw = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const ids = useMemo(() => {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }, [raw]);

  const toggle = useCallback(
    (id) => {
      const next = ids.includes(id)
        ? ids.filter((x) => x !== id)
        : [...ids, id];
      try {
        window.localStorage.setItem(KEY, JSON.stringify(next));
      } catch {
        // storage unavailable (private mode) — dispatch still notifies listeners in this tab
      }
      window.dispatchEvent(new CustomEvent(EVENT, { detail: { ids: next } }));
    },
    [ids]
  );

  return { ids, toggle, isShortlisted: (id) => ids.includes(id) };
}
