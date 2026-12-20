"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useKindeBrowserClient } from "@kinde-oss/kinde-auth-nextjs";
import { csrfFetch } from "@/lib/csrfFetch.js";

const ANON_KEY = "nestora-shortlist";

// Module-level store so every useShortlist() instance (cards + explorer)
// stays in sync without prop drilling.
const store = {
  ids: [],
  listeners: new Set(),
  set(next) {
    if (next === this.ids) return;
    this.ids = next;
    for (const listener of this.listeners) listener();
  },
};

function readAnonIds() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(ANON_KEY) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeAnonIds(ids) {
  try {
    window.localStorage.setItem(ANON_KEY, JSON.stringify(ids));
  } catch {
    // storage unavailable (private mode) — in-memory state still works
  }
}

async function fetchDbIds() {
  const res = await csrfFetch("/api/shortlist");
  if (!res.ok) throw new Error(`Shortlist load failed (${res.status})`);
  const data = await res.json();
  return data.slugs ?? [];
}

/**
 * Shortlist backed by the DB (/api/shortlist) for signed-in users.
 * Anonymous visitors keep a localStorage-only list, which is merged
 * into the account on first signed-in load.
 */
export function useShortlist() {
  const { user, isLoading } = useKindeBrowserClient();
  const [ids, setIds] = useState(() => store.ids);
  const userEmail = user?.email ?? null;
  const loadedForRef = useRef(null);

  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === ANON_KEY && !userEmail) store.set(readAnonIds());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [userEmail]);

  useEffect(() => {
    const sync = () => setIds(store.ids);
    store.listeners.add(sync);
    return () => store.listeners.delete(sync);
  }, []);

  useEffect(() => {
    if (isLoading) return;
    const key = userEmail ?? "anon";
    if (loadedForRef.current === key) return;
    loadedForRef.current = key;

    let cancelled = false;
    (async () => {
      try {
        if (userEmail) {
          let dbIds = await fetchDbIds();
          const anonIds = readAnonIds();
          if (anonIds.length) {
            const res = await csrfFetch("/api/shortlist", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ slugs: anonIds }),
            });
            if (res.ok) {
              const data = await res.json();
              dbIds = data.slugs ?? dbIds;
              writeAnonIds([]);
            }
          }
          if (!cancelled) store.set(dbIds);
        } else if (!cancelled) {
          store.set(readAnonIds());
        }
      } catch {
        if (!cancelled && !userEmail) store.set(readAnonIds());
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isLoading, userEmail]);

  // Monotonically increasing so a stale API response from an earlier toggle
  // can never overwrite a newer one.
  const pendingSeq = useRef(0);

  const toggle = useCallback(
    async (id) => {
      if (isLoading) return;
      const seq = ++pendingSeq.current;
      const prev = store.ids;
      const has = prev.includes(id);
      const next = has ? prev.filter((x) => x !== id) : [...prev, id];
      store.set(next);

      if (!userEmail) {
        writeAnonIds(next);
        return;
      }
      try {
        const res = await csrfFetch("/api/shortlist", {
          method: has ? "DELETE" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ slug: id }),
        });
        if (!res.ok) throw new Error(`Shortlist update failed (${res.status})`);
        // Re-fetch authoritative state instead of trusting the response body,
        // so interleaved toggles for different IDs can never clobber each other.
        if (seq !== pendingSeq.current) return;
        const fresh = await fetchDbIds();
        if (seq !== pendingSeq.current) return;
        store.set(fresh);
      } catch (err) {
        if (seq !== pendingSeq.current) return;
        console.error("[shortlist]", err);
        store.set(prev);
      }
    },
    [isLoading, userEmail],
  );

  return { ids, toggle, isShortlisted: (id) => ids.includes(id) };
}
