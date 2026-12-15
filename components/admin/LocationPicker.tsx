"use client";

import { useEffect, useRef } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

type Props = { lat?: number; lng?: number; onPick: (lat: number, lng: number) => void };

const DEFAULT_CENTER: [number, number] = [77.5946, 12.9716]; // Bengaluru

/**
 * Small inline preview + "click to set location" picker for the listing form. Deliberately not a drag-to-correct
 * marker (see the admin report): clicking anywhere on the map drops the pin there, which is enough for an admin
 * fixing up a listing and much less code than wiring up drag state. Shares the MapTiler key and missing-key
 * placeholder behaviour with the public map (components/PropertyDiscovery/InteractiveMap.tsx), but skips that
 * component's ivory/warm runtime styling — this is an internal tool, not customer-facing.
 */
export default function LocationPicker({ lat, lng, onPick }: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markerRef = useRef<maplibregl.Marker | null>(null);
  const onPickRef = useRef(onPick);
  onPickRef.current = onPick;

  const key = process.env.NEXT_PUBLIC_MAPTILER_KEY;
  const hasPin = typeof lat === "number" && typeof lng === "number" && Number.isFinite(lat) && Number.isFinite(lng);

  useEffect(() => {
    if (!key || !containerRef.current || mapRef.current) return;
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: `https://api.maptiler.com/maps/basic-v2/style.json?key=${key}`,
      center: hasPin ? [lng!, lat!] : DEFAULT_CENTER,
      zoom: hasPin ? 14 : 11,
      attributionControl: { compact: true },
    });
    mapRef.current = map;
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    map.on("click", (e) => onPickRef.current(e.lngLat.lat, e.lngLat.lng));
    return () => {
      markerRef.current?.remove();
      markerRef.current = null;
      map.remove();
      mapRef.current = null;
    };
    // `key` is fixed at build time; the initial lat/lng only seed the first render's center
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (!hasPin) {
      markerRef.current?.remove();
      markerRef.current = null;
      return;
    }
    if (!markerRef.current) {
      const el = document.createElement("div");
      el.className = "pd-marker pd-marker--selected";
      el.innerHTML = '<span class="pd-marker__dot"></span>';
      markerRef.current = new maplibregl.Marker({ element: el, anchor: "center" }).setLngLat([lng!, lat!]).addTo(map);
    } else {
      markerRef.current.setLngLat([lng!, lat!]);
    }
  }, [lat, lng, hasPin]);

  if (!key) {
    return (
      <div className="admin-sub" style={{ padding: 16, border: "1px dashed var(--line-2)", borderRadius: "var(--r-md)" }}>
        Map preview needs NEXT_PUBLIC_MAPTILER_KEY to be set.
      </div>
    );
  }

  return (
    <div>
      <div ref={containerRef} style={{ height: 220, borderRadius: "var(--r-md)", overflow: "hidden", border: "1px solid var(--line)" }} />
      <p className="admin-sub" style={{ marginTop: 6 }}>Click anywhere on the map to set the pin to that spot.</p>
    </div>
  );
}
