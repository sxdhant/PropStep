"use client";

import { useMemo, useState } from "react";
import LocationPermission from "./LocationPermission";
import PropertyFilters, { type SortMode } from "./PropertyFilters";
import InteractiveMap from "./InteractiveMap";
import NearbyPropertyList from "./NearbyPropertyList";
import { useGeolocation } from "@/lib/maps/useGeolocation";
import { haversineKm } from "@/lib/maps/distance";
import type { DiscoverableListing } from "./types";

type Props = { listings: DiscoverableListing[] };

/**
 * Orchestrates "Explore Properties Near Me": owns the selected marker/card, the type filter and the sort mode,
 * and is the single source of truth for all three — the map and the list are both just views over this state,
 * never duplicating it themselves.
 */
export default function PropertyDiscovery({ listings }: Props) {
  const geo = useGeolocation();
  const [selected, setSelected] = useState<string | null>(null);
  const [type, setType] = useState("");
  const [sort, setSort] = useState<SortMode>("distance");
  const [localityQuery, setLocalityQuery] = useState("");

  const userLocation = geo.state.status === "granted" && typeof geo.state.lat === "number" && typeof geo.state.lng === "number" ? { lat: geo.state.lat, lng: geo.state.lng } : null;

  const byType = useMemo(() => (type ? listings.filter((l) => l.type === type) : listings), [listings, type]);

  // The fallback locality search only matters once there's no location to sort by (denied/unavailable/etc.) —
  // with a location, the map and "nearest first" already do the finding.
  const byLocality = useMemo(() => {
    const q = localityQuery.trim().toLowerCase();
    if (!q || userLocation) return byType;
    return byType.filter((l) => l.locality.toLowerCase().includes(q));
  }, [byType, localityQuery, userLocation]);

  const distances = useMemo(() => {
    if (!userLocation) return {} as Record<string, number>;
    const out: Record<string, number> = {};
    for (const l of byLocality) out[l.slug] = haversineKm(userLocation, { lat: l.lat, lng: l.lng });
    return out;
  }, [byLocality, userLocation]);

  const sorted = useMemo(() => {
    const list = [...byLocality];
    if (sort === "distance" && userLocation) list.sort((a, b) => distances[a.slug] - distances[b.slug]);
    else list.sort((a, b) => (a.posted < b.posted ? 1 : a.posted > b.posted ? -1 : 0));
    return list;
  }, [byLocality, sort, userLocation, distances]);

  if (!listings.length) {
    return (
      <div className="pd-empty">
        <p className="pd-empty__title">Map pins are on the way.</p>
        <p>We&rsquo;re adding exact locations to our listings so you can browse them on a map. Check back soon.</p>
      </div>
    );
  }

  return (
    <div className="pd">
      <div className="pd__top">
        <LocationPermission status={geo.state.status} message={geo.message} onRequest={geo.request} localityQuery={localityQuery} onLocalityQuery={setLocalityQuery} />
      </div>
      {/* Map first, then the filters and the horizontal carousel below it — every screen size (CSS reorders
          .pd__map ahead of .pd__panel; see app/globals.css). */}
      <div className="pd__layout">
        <div className="pd__panel">
          <PropertyFilters type={type} onType={setType} sort={sort} onSort={setSort} hasLocation={!!userLocation} />
          <NearbyPropertyList listings={sorted} distances={distances} selected={selected} onSelect={setSelected} />
        </div>
        <div className="pd__map">
          <InteractiveMap listings={sorted} userLocation={userLocation} selected={selected} onSelect={setSelected} />
        </div>
      </div>
    </div>
  );
}
