"use client";

import { PROPERTY_TYPES } from "@/lib/budgets";
import Icon from "@/components/Icon";
import Dropdown from "@/components/Dropdown";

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
      <Dropdown
        label="Property type"
        icon="building"
        width={210}
        className="pd-filters__type"
        value={type}
        onChange={onType}
        search="Search types"
        options={[{ value: "", label: "All types" }, ...PROPERTY_TYPES.map((t) => ({ value: t, label: t }))]}
      />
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
