"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import Icon from "@/components/Icon";
import { haversineKm } from "@/lib/maps/distance";
import { createPropertyMarkerElement, setPropertyMarkerSelected } from "./PropertyMarker";
import { createUserLocationMarkerElement } from "./UserLocationMarker";
import PropertyPopup from "./PropertyPopup";
import type { DiscoverableListing } from "./types";

type Props = {
  listings: DiscoverableListing[];
  userLocation: { lat: number; lng: number } | null;
  selected: string | null;
  onSelect: (slug: string | null) => void;
};

/*
 * Base style: MapTiler's hosted "basic-v2" — a light, minimal vector style (MapTiler's closest match to a
 * CARTO-style "positron"/light basemap). `warmUpStyle` below then nudges its paint/layout properties at runtime
 * towards the site's warm ivory/beige/charcoal palette with an orange accent, and a CSS filter + translucent
 * ivory wash (in globals.css, `.pd-map__wash`) finish the look. True custom styling — editing the style itself
 * in MapTiler Cloud's studio — needs an account/access this environment doesn't have; this is the closest
 * approximation achievable purely at runtime against a stock style.
 */
const styleUrl = (key: string) => `https://api.maptiler.com/maps/basic-v2/style.json?key=${key}`;

// Under Turbopack (and some webpack setups), maplibre-gl can't resolve its own worker script from
// `import.meta.url` at runtime, producing "Worker failed to load". Pointing it at the static copy in
// /public (kept in sync by scripts/copy-maplibre-worker.mjs, run on postinstall) sidesteps that.
maplibregl.setWorkerUrl("/maplibre-gl-worker.mjs");

function warmUpStyle(map: maplibregl.Map) {
  const layers = map.getStyle()?.layers;
  if (!layers) return;
  for (const layer of layers) {
    try {
      if (layer.type === "background") map.setPaintProperty(layer.id, "background-color", "#f7efe1");
      else if (layer.type === "fill" && /water/i.test(layer.id)) map.setPaintProperty(layer.id, "fill-color", "#aac4c9");
      else if (layer.type === "fill" && /landcover|landuse|park|wood|forest|grass/i.test(layer.id)) map.setPaintProperty(layer.id, "fill-color", "#d9c99a");
      else if (layer.type === "fill" && /building/i.test(layer.id)) map.setPaintProperty(layer.id, "fill-color", "#c9b791");
      else if (layer.type === "line" && /road|street|highway|bridge|path/i.test(layer.id) && !/label/i.test(layer.id)) map.setPaintProperty(layer.id, "line-color", "#8a7752");
      if (layer.type === "symbol" && /minor/i.test(layer.id) && /label/i.test(layer.id)) {
        // Spec: hide minor-road labels so the map stays legible at a glance
        map.setLayoutProperty(layer.id, "visibility", "none");
      } else if (layer.type === "symbol" && /label/i.test(layer.id)) {
        map.setPaintProperty(layer.id, "text-color", "#4a4030");
        map.setPaintProperty(layer.id, "text-halo-color", "#f7efe1");
      }
    } catch {
      // Layer ids/paint properties vary by MapTiler style version — skip anything unsupported rather than crash
    }
  }
}

/** Default view until real markers move it: central Bengaluru, where this site's listings are concentrated. */
const DEFAULT_CENTER: [number, number] = [77.5946, 12.9716];

export default function InteractiveMap({ listings, userLocation, selected, onSelect }: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const washRef = useRef<HTMLDivElement | null>(null);
  const markersRef = useRef(new Map<string, { marker: maplibregl.Marker; el: HTMLDivElement }>());
  const userMarkerRef = useRef<maplibregl.Marker | null>(null);
  const popupRef = useRef<{ popup: maplibregl.Popup; root: Root } | null>(null);
  const suppressCloseRef = useRef(false);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const selectedRef = useRef(selected);
  selectedRef.current = selected;
  const [ready, setReady] = useState(false);

  const key = process.env.NEXT_PUBLIC_MAPTILER_KEY;

  const closePopup = useCallback(() => {
    if (!popupRef.current) return;
    suppressCloseRef.current = true;
    const { popup, root } = popupRef.current;
    popup.remove();
    popupRef.current = null;
    suppressCloseRef.current = false;
    // React forbids unmounting a root synchronously while another render is in flight (this runs from an
    // effect that fires alongside the `selected` state update that triggers it) — defer past that render.
    setTimeout(() => root.unmount(), 0);
  }, []);

  // Create the map once. Guarded by mapRef (not just a mount flag), so React StrictMode's dev-only
  // mount -> cleanup -> mount still ends with exactly one live map: the cleanup below always tears down
  // what this effect created before a second run can create another.
  useEffect(() => {
    if (!key || !containerRef.current || mapRef.current) return;
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: styleUrl(key),
      center: DEFAULT_CENTER,
      zoom: 11,
      attributionControl: { compact: true },
    });
    mapRef.current = map;
    map.addControl(new maplibregl.NavigationControl({ showCompass: false, showZoom: true }), "top-right");

    const wash = document.createElement("div");
    wash.className = "pd-map__wash";
    wash.setAttribute("aria-hidden", "true");
    containerRef.current.appendChild(wash);
    washRef.current = wash;

    const onLoad = () => {
      setReady(true);
      warmUpStyle(map);
    };
    map.once("load", onLoad);

    // Confirmed with devtools measurements: this panel's height (clamp(360px, 60vh, 560px), inside a flex
    // layout) isn't always settled yet when the map is constructed, so the canvas can get sized to a stale,
    // shorter box than the wrap ends up at — leaving a real gap of blank space at the bottom that never
    // corrects itself without this. A ResizeObserver keeps the canvas matched to the container's real size.
    const resizeObserver = new ResizeObserver(() => map.resize());
    resizeObserver.observe(containerRef.current);
    // MapLibre's own first measurement (taken synchronously during construction) can be wrong if the
    // container's height genuinely never changes afterward — ResizeObserver then has nothing new to
    // report, so the wrong size sticks. Forcing one resize after a real paint corrects that first guess.
    const raf = requestAnimationFrame(() => map.resize());

    return () => {
      cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      closePopup();
      for (const { marker } of markersRef.current.values()) marker.remove();
      markersRef.current.clear();
      userMarkerRef.current?.remove();
      userMarkerRef.current = null;
      washRef.current?.remove();
      washRef.current = null;
      map.remove();
      mapRef.current = null;
      setReady(false);
    };
    // `key` is a NEXT_PUBLIC_* env var, fixed at build time; `closePopup` is a stable ref-only callback.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  // Property markers: created once per slug, updated in place on selection, removed when filtered out.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    const seen = new Set<string>();
    for (const l of listings) {
      seen.add(l.slug);
      const existing = markersRef.current.get(l.slug);
      if (existing) {
        setPropertyMarkerSelected(existing.el, l.slug === selected);
        continue;
      }
      const el = createPropertyMarkerElement({ selected: l.slug === selected });
      const open = () => onSelectRef.current(selectedRef.current === l.slug ? null : l.slug);
      el.addEventListener("click", open);
      el.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          open();
        }
      });
      const marker = new maplibregl.Marker({ element: el, anchor: "bottom" }).setLngLat([l.lng, l.lat]).addTo(map);
      markersRef.current.set(l.slug, { marker, el });
    }
    for (const [slug, entry] of markersRef.current) {
      if (!seen.has(slug)) {
        entry.marker.remove();
        markersRef.current.delete(slug);
      }
    }
  }, [listings, selected, ready]);

  // "You are here" marker, kept in step with the geolocation hook's last reading.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    if (!userLocation) {
      userMarkerRef.current?.remove();
      userMarkerRef.current = null;
      return;
    }
    if (!userMarkerRef.current) {
      userMarkerRef.current = new maplibregl.Marker({ element: createUserLocationMarkerElement(), anchor: "center" })
        .setLngLat([userLocation.lng, userLocation.lat])
        .addTo(map);
    } else {
      userMarkerRef.current.setLngLat([userLocation.lng, userLocation.lat]);
    }
  }, [userLocation, ready]);

  // Fit the viewport to whatever is on screen. `listings` is already a memoized, filtered/sorted array from the
  // parent, so this only re-fits when the visible set or the user's location actually changes — not on every
  // marker selection.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    if (!listings.length && !userLocation) return;
    const bounds = new maplibregl.LngLatBounds();
    for (const l of listings) bounds.extend([l.lng, l.lat]);
    if (userLocation) bounds.extend([userLocation.lng, userLocation.lat]);
    if (bounds.isEmpty()) return;
    map.fitBounds(bounds, { padding: 56, maxZoom: 15, duration: 600 });
  }, [ready, listings, userLocation]);

  // The popup: mounts a real React component (PropertyPopup) into the maplibre Popup's DOM via its own root.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    closePopup();
    if (!selected) return;
    const listing = listings.find((l) => l.slug === selected);
    if (!listing) return;
    const container = document.createElement("div");
    const root = createRoot(container);
    const distanceKm = userLocation ? haversineKm(userLocation, { lat: listing.lat, lng: listing.lng }) : undefined;
    root.render(<PropertyPopup listing={listing} distanceKm={distanceKm} />);
    // closeOnClick stays false: the marker click that opens this popup bubbles up to the map itself, and
    // with it true the popup would see that same click as "clicked elsewhere" and close in the same tick
    // it just opened — selection state (via onSelect) already governs when this popup should be open.
    const popup = new maplibregl.Popup({ closeButton: true, closeOnClick: false, offset: 18, maxWidth: "190px", className: "pd-popup-wrap" })
      .setLngLat([listing.lng, listing.lat])
      .setDOMContent(container)
      .addTo(map);
    popup.on("close", () => {
      if (suppressCloseRef.current) return;
      root.unmount();
      popupRef.current = null;
      onSelectRef.current(null);
    });
    popupRef.current = { popup, root };
  }, [selected, listings, userLocation, ready, closePopup]);

  if (!key) {
    return (
      <div className="pd-map pd-map--placeholder" role="img" aria-label="Map unavailable">
        <Icon name="compass" className="icon--lg" />
        <p>Map preview isn&rsquo;t set up yet.</p>
        <p className="pd-map__hint">Add a MapTiler key (NEXT_PUBLIC_MAPTILER_KEY) to show the interactive map.</p>
      </div>
    );
  }

  return (
    <div className="pd-map-wrap">
      <div ref={containerRef} className="pd-map" />
      <button
        type="button"
        className="pd-map__recenter"
        disabled={!userLocation}
        onClick={() => userLocation && mapRef.current?.flyTo({ center: [userLocation.lng, userLocation.lat], zoom: 14 })}
        aria-label="Recenter on my location"
        title="Recenter on my location"
      >
        <Icon name="compass" className="icon--sm" />
      </button>
    </div>
  );
}
