"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import { useKindeBrowserClient } from "@kinde-oss/kinde-auth-nextjs";

const ANON_KEY = "nestora-shortlist";
const EVENT = "nestora-shortlist-change";

function keyForUser(userId) {
  return userId ? `${ANON_KEY}:${userId}` : ANON_KEY;
}

export function useShortlist() {
  const { user, isLoading } = useKindeBrowserClient();
  const key = keyForUser(user?.id);
  const subscribe = useCallback((callback) => {
    window.addEventListener(EVENT, callback);
    window.addEventListener("storage", callback);
    return () => {
      window.removeEventListener(EVENT, callback);
      window.removeEventListener("storage", callback);
    };
  }, []);

  const getSnapshot = useCallback(() => {
    try {
      return window.localStorage.getItem(key) || "[]";
    } catch {
      return "[]";
    }
  }, [key]);

  const getServerSnapshot = useCallback(() => "[]", []);

  const raw = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const ids = useMemo(() => {
    if (isLoading) return [];
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }, [raw, isLoading]);

  const toggle = useCallback(
    (id) => {
      if (isLoading) return;
      let current = [];
      try {
        const parsed = JSON.parse(window.localStorage.getItem(key) || "[]");
        current = Array.isArray(parsed) ? parsed : [];
      } catch {
        current = [];
      }
      const next = current.includes(id)
        ? current.filter((x) => x !== id)
        : [...current, id];
      try {
        window.localStorage.setItem(key, JSON.stringify(next));
      } catch {
        // storage unavailable (private mode) — dispatch still notifies listeners in this tab
      }
      window.dispatchEvent(new CustomEvent(EVENT, { detail: { ids: next } }));
    },
    [isLoading, key]
  );

  return { ids, toggle, isShortlisted: (id) => ids.includes(id) };
}
