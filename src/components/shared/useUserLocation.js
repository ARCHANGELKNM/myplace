"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const DEFAULT_TIMEOUT = 10000;

export function useUserLocation({ autoLocate = true } = {}) {
  const [status, setStatus] = useState("idle");
  const [isLocating, setIsLocating] = useState(false);
  const mountedRef = useRef(false);

  const locate = useCallback((onSuccess) => {
    if (!("geolocation" in navigator)) {
      setStatus("unsupported");
      return;
    }
    if (status === "denied" || status === "unsupported" || status === "locating") {
      return;
    }
    setStatus("locating");
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (!mountedRef.current) return;
        setStatus("granted");
        setIsLocating(false);
        onSuccess?.({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
      },
      () => {
        if (!mountedRef.current) return;
        setStatus("denied");
        setIsLocating(false);
      },
      { enableHighAccuracy: true, timeout: DEFAULT_TIMEOUT }
    );
  }, [status]);

  useEffect(() => {
    mountedRef.current = true;
    if (!autoLocate || !("geolocation" in navigator)) {
      return () => {
        mountedRef.current = false;
      };
    }
    let timer = null;
    if (status === "idle") {
      timer = setTimeout(() => {
        if (mountedRef.current && status === "idle") {
          locate();
        }
      }, 0);
    }
    return () => {
      mountedRef.current = false;
      if (timer) clearTimeout(timer);
    };
  }, [autoLocate, status, locate]);

  return { status, locate, isLocating };
}
