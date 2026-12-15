"use client";

import Link from "next/link";
import { useState } from "react";
import Icon from "./Icon";
import Dropdown from "./Dropdown";
import { ListingCard } from "./cards";
import { resaleCategory, type ResaleCategory } from "@/lib/budgets";
import type { Listing } from "@/lib/types";

const TABS: { key: ResaleCategory; label: string; empty: string }[] = [
  { key: "residential", label: "Residential", empty: "No resale homes listed right now." },
  { key: "commercial", label: "Commercial", empty: "No commercial properties listed right now." },
  { key: "plots", label: "Plots", empty: "No plots listed right now." },
];

const SORTS = [
  ["recommended", "Recommended"],
  ["newest", "Newest first"],
  ["price-asc", "Price: low to high"],
  ["price-desc", "Price: high to low"],
  ["area-desc", "Largest first"],
] as const;

const PAGE = 9;

/** Resale listings: Residential / Commercial / Plots chips, sort, a grid like /properties/, and "Show more" for long lists */
export default function ResaleBrowser({ listings }: { listings: Listing[] }) {
  const [tab, setTab] = useState<ResaleCategory>(() => TABS.find((t) => listings.some((l) => resaleCategory(l.type) === t.key))?.key ?? "residential");
  const [sort, setSort] = useState("recommended");
  const [limit, setLimit] = useState(PAGE);

  const counts = Object.fromEntries(TABS.map((t) => [t.key, listings.filter((l) => resaleCategory(l.type) === t.key).length]));
  const items = listings.filter((l) => resaleCategory(l.type) === tab);
  if (sort === "price-asc") items.sort((a, b) => a.price - b.price);
  else if (sort === "price-desc") items.sort((a, b) => b.price - a.price);
  else if (sort === "newest") items.sort((a, b) => b.posted.localeCompare(a.posted));
  else if (sort === "area-desc") items.sort((a, b) => b.area - a.area);
  const shown = items.slice(0, limit);
  const current = TABS.find((t) => t.key === tab)!;

  return (
    <section className="section" id="resale-list" style={{ paddingTop: "clamp(28px,4vw,44px)" }}>
      <div className="container">
        <div className="seg" role="tablist" aria-label="Resale category" style={{ "--i": TABS.findIndex((t) => t.key === tab), "--n": TABS.length } as React.CSSProperties}>
          <span className="seg__thumb" aria-hidden="true" />
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              className="seg__btn"
              aria-selected={tab === t.key}
              onClick={() => {
                setTab(t.key);
                setLimit(PAGE);
              }}
            >
              {t.label} <span className="count">({counts[t.key]})</span>
            </button>
          ))}
        </div>
        <div className="results-bar">
          <div className="results-bar__meta">
            <p className="results-meta" aria-live="polite">
              <b>{items.length}</b> {items.length === 1 ? "property" : "properties"}
            </p>
          </div>
          <Dropdown
            label="Sort by"
            icon="sort"
            width={168}
            className="dd--inline"
            emptyValue="recommended"
            value={sort}
            onChange={setSort}
            options={SORTS.map(([v, l]) => ({ value: v, label: l }))}
          />
        </div>
        {items.length ? (
          <div className="card-grid card-grid--3 seg-panel" key={tab}>
            {shown.map((l, i) => (
              <ListingCard key={l.slug} l={l} eager={i < 3} />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <span className="icon-wrap">
              <Icon name="search" />
            </span>
            <h2 className="h4">{current.empty}</h2>
            <p className="muted" style={{ maxWidth: "46ch" }}>
              Our advisors see new stock before it goes online. Share your brief and we’ll send matches within 48 hours.
            </p>
            <div className="btn-row" style={{ justifyContent: "center" }}>
              <Link className="btn" href="/contact-us/?type=buy">
                Share your brief
              </Link>
            </div>
          </div>
        )}
        {items.length > limit ? (
          <div className="btn-row" style={{ justifyContent: "center", marginTop: 28 }}>
            <button className="btn btn--outline" type="button" onClick={() => setLimit((n) => n + PAGE)}>
              Show more ({items.length - limit} more)
            </button>
          </div>
        ) : null}
      </div>
    </section>
  );
}
