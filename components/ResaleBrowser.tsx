"use client";

import Link from "next/link";
import { useState } from "react";
import Icon from "./Icon";
import Dropdown from "./Dropdown";
import { ListingCard } from "./cards";
import { resaleCategory, type ResaleCategory } from "@/lib/budgets";
import type { Listing } from "@/lib/types";

type Tab = { key: string; label: string; empty: string; test: (l: Listing) => boolean };
const cat = (c: ResaleCategory) => (l: Listing) => resaleCategory(l.type) === c;
const CATEGORY_TABS: Tab[] = [
  { key: "residential", label: "Residential", empty: "No resale homes listed right now.", test: cat("residential") },
  { key: "commercial", label: "Commercial", empty: "No commercial properties listed right now.", test: cat("commercial") },
  { key: "plots", label: "Plots", empty: "No plots listed right now.", test: cat("plots") },
];
/** The Commercial page switches between what is for sale and what is for rent */
const PURPOSE_TABS: Tab[] = [
  { key: "sale", label: "For sale", empty: "No commercial spaces for sale right now.", test: (l) => l.intent !== "rent" },
  { key: "rent", label: "For rent", empty: "No commercial spaces for rent right now.", test: (l) => l.intent === "rent" },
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
export default function ResaleBrowser({ listings, categories = ["residential", "commercial", "plots"], purpose = false, id = "resale-list" }: { listings: Listing[]; categories?: ResaleCategory[]; /** Tabs are For sale / For rent instead of categories */ purpose?: boolean; id?: string }) {
  const TABS = purpose ? PURPOSE_TABS : CATEGORY_TABS.filter((t) => categories.includes(t.key as ResaleCategory));
  const [tab, setTab] = useState<string>(() => TABS.find((t) => listings.some(t.test))?.key ?? TABS[0].key);
  const [sort, setSort] = useState("recommended");
  const [limit, setLimit] = useState(PAGE);

  const counts = Object.fromEntries(TABS.map((t) => [t.key, listings.filter(t.test).length]));
  const current = TABS.find((t) => t.key === tab)!;
  const items = listings.filter(current.test);
  if (sort === "price-asc") items.sort((a, b) => a.price - b.price);
  else if (sort === "price-desc") items.sort((a, b) => b.price - a.price);
  else if (sort === "newest") items.sort((a, b) => b.posted.localeCompare(a.posted));
  else if (sort === "area-desc") items.sort((a, b) => b.area - a.area);
  const shown = items.slice(0, limit);

  return (
    <section className="section" id={id} style={{ paddingTop: "clamp(28px,4vw,44px)" }}>
      <div className="container">
        {TABS.length > 1 ? (
        <div className="seg" role="tablist" aria-label={purpose ? "For sale or for rent" : "Category"} style={{ "--i": TABS.findIndex((t) => t.key === tab), "--n": TABS.length } as React.CSSProperties}>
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
        ) : null}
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
