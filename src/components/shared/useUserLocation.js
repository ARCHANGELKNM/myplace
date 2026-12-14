"use client";

import { useCallback, useState } from "react";

const DEFAULT_TIMEOUT = 10000;

export function useUserLocation() {
  const [status, setStatus] = useState("idle");
  const [isLocating, setIsLocating] = useState(false);

  const locate = useCallback(
    (onSuccess) => {
      if (!("geolocation" in navigator)) {
        setStatus("unsupported");
        return;
      }
      setStatus("locating");
      setIsLocating(true);
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setStatus("granted");
          setIsLocating(false);
          onSuccess({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
          });
        },
        () => {
          setStatus("denied");
          setIsLocating(false);
        },
        { enableHighAccuracy: true, timeout: DEFAULT_TIMEOUT }
      );
    },
    []
  );

  return { status, locate, isLocating };
}
