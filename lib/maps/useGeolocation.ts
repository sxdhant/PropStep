"use client";

import { useCallback, useRef, useState } from "react";

export type GeoStatus = "idle" | "requesting" | "granted" | "denied" | "unavailable" | "timeout" | "unsupported";
export type GeoState = { status: GeoStatus; lat?: number; lng?: number };

const MESSAGES: Record<Exclude<GeoStatus, "idle" | "requesting" | "granted">, string> = {
  denied: "Location access was declined. You can still browse by typing your locality below.",
  unavailable: "Your location could not be determined right now. Try again, or search by locality instead.",
  timeout: "Finding your location took too long. Try again, or search by locality instead.",
  unsupported: "This browser doesn't support location lookup. Search by locality instead.",
};

/**
 * Browser geolocation, requested only on an explicit user action (never on mount). Coordinates stay in this
 * component's state for local distance math only — they are never sent to analytics or logged to the server.
 */
export function useGeolocation() {
  const [state, setState] = useState<GeoState>({ status: "idle" });
  const pending = useRef(false);

  const request = useCallback(() => {
    if (pending.current) return;
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setState({ status: "unsupported" });
      return;
    }
    pending.current = true;
    setState({ status: "requesting" });
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        pending.current = false;
        setState({ status: "granted", lat: pos.coords.latitude, lng: pos.coords.longitude });
      },
      (err) => {
        pending.current = false;
        if (err.code === err.PERMISSION_DENIED) setState({ status: "denied" });
        else if (err.code === err.POSITION_UNAVAILABLE) setState({ status: "unavailable" });
        else if (err.code === err.TIMEOUT) setState({ status: "timeout" });
        else setState({ status: "unavailable" });
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 60_000 },
    );
  }, []);

  const reset = useCallback(() => setState({ status: "idle" }), []);

  return { state, request, reset, message: state.status in MESSAGES ? MESSAGES[state.status as keyof typeof MESSAGES] : undefined };
}
