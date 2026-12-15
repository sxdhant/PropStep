"use client";

import { useEffect, useRef } from "react";
import NearbyPropertyCard from "./NearbyPropertyCard";
import type { DiscoverableListing } from "./types";

type Props = {
  listings: DiscoverableListing[];
  distances: Record<string, number>;
  selected: string | null;
  onSelect: (slug: string | null) => void;
};

/** Left panel on desktop, horizontal carousel on mobile (CSS handles the layout switch at the 900px breakpoint). */
export default function NearbyPropertyList({ listings, distances, selected, onSelect }: Props) {
  const railRef = useRef<HTMLDivElement | null>(null);

  // Keep the selected card in view when the matching marker is clicked on the map.
  useEffect(() => {
    if (!selected) return;
    railRef.current?.querySelector<HTMLElement>(`[data-slug="${CSS.escape(selected)}"]`)?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
  }, [selected]);

  if (!listings.length) {
    return <p className="pd-list__empty admin-sub">No properties match these filters yet.</p>;
  }

  return (
    <div className="pd-list" ref={railRef}>
      {listings.map((l) => (
        <div key={l.slug} data-slug={l.slug} className="pd-list__item">
          <NearbyPropertyCard listing={l} distanceKm={distances[l.slug]} selected={selected === l.slug} onSelect={() => onSelect(selected === l.slug ? null : l.slug)} />
        </div>
      ))}
    </div>
  );
}
