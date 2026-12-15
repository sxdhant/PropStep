"use client";

import { PROPERTY_TYPES } from "@/lib/budgets";
import Icon from "@/components/Icon";

export type SortMode = "distance" | "newest";

type Props = {
  type: string;
  onType: (t: string) => void;
  sort: SortMode;
  onSort: (s: SortMode) => void;
  hasLocation: boolean;
};

export default function PropertyFilters({ type, onType, sort, onSort, hasLocation }: Props) {
  return (
    <div className="pd-filters">
      <label className="pd-filters__type">
        <span className="pd-filters__label">Property type</span>
        <select value={type} onChange={(e) => onType(e.target.value)}>
          <option value="">All types</option>
          {PROPERTY_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </label>
      <div className="pd-filters__sort" role="group" aria-label="Sort properties">
        <button type="button" className={sort === "distance" ? "is-on" : undefined} disabled={!hasLocation} onClick={() => onSort("distance")} title={hasLocation ? undefined : "Share your location to sort by distance"}>
          <Icon name="compass" className="icon--sm" /> Nearest first
        </button>
        <button type="button" className={sort === "newest" ? "is-on" : undefined} onClick={() => onSort("newest")}>
          <Icon name="sort" className="icon--sm" /> Newest first
        </button>
      </div>
    </div>
  );
}
