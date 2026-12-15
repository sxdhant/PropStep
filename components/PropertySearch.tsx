"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import Icon from "./Icon";
import Dropdown from "./Dropdown";
import { matchesKeywords } from "@/lib/keywords";
import { listingPath } from "@/lib/format";
import { photoUrl } from "@/lib/img";
import { ListingCard } from "./cards";
import UrlParams, { animateIn, writeQuery } from "./UrlParams";
import { BUDGETS, PROPERTY_TYPES as TYPES } from "@/lib/budgets";
import type { Listing } from "@/lib/types";

const SORTS = [
  ["recommended", "Recommended"],
  ["newest", "Newest first"],
  ["price-asc", "Price: low to high"],
  ["price-desc", "Price: high to low"],
  ["area-desc", "Largest first"],
] as const;

const BHKS = [
  { value: "", label: "Any BHK" },
  { value: "2", label: "2 BHK" },
  { value: "3", label: "3 BHK" },
  { value: "4", label: "4+ BHK" },
];

/** A locality to search by, and the zones it falls in */
type Area = { name: string; zones: string[] };
const inZone = (a: Area, zone: string) => !zone || a.zones.includes(zone);

/** What's searched for ("" = any) */
type Query = { city: string; zone: string; locality: string; type: string; bhk: string; budget: string; text: string };
const blank = (city: string): Query => ({ city, zone: "", locality: "", type: "", bhk: "", budget: "", text: "" });

type Props = {
  listings: Listing[];
  /** The cities to choose from; the first is the default */
  cities: string[];
  /** The zones to choose from (North, South, …) */
  zones: string[];
  /** Each city's localities, A–Z: the Locality choices follow the chosen city and zone */
  areas: Record<string, Area[]>;
};

/**
 * The search bar on /properties/: City, Zone, Locality (in that zone), Property type, Bedrooms and Budget in one bar.
 * The choices are a draft until Search runs them; the sort applies at once.
 */
export default function PropertySearch({ listings, cities, zones, areas }: Props) {
  const defaultCity = cities[0];
  const [query, setQuery] = useState<Query>(() => blank(defaultCity));
  const [draft, setDraft] = useState<Query>(() => blank(defaultCity));
  const [sort, setSort] = useState("recommended");
  const [ready, setReady] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(true);
  const [textInput, setTextInput] = useState("");
  const lastWritten = useRef<string | null>(null);
  const firstRun = useRef(true);
  const gridRef = useRef<HTMLDivElement>(null);

  const areasOf = (q: Query) => (areas[q.city] ?? []).filter((a) => inZone(a, q.zone));
  const filterCount = [query.zone, query.locality, query.type, query.bhk, query.budget].filter(Boolean).length;
  const activeCount = [query.zone, query.locality, query.type, query.bhk, query.budget, query.text].filter(Boolean).length;

  const onParams = useCallback(
    (p: URLSearchParams) => {
      if (p.toString() === lastWritten.current) return;
      const city = cities.find((x) => x === p.get("city")) ?? cities[0];
      const zone = zones.find((x) => x === p.get("zone")) ?? "";
      // ?locality=…, or a locality name in ?q= (older links)
      const qp = p.get("q") || "";
      const isLoc = (areas[city] ?? []).some((a) => a.name === qp && inZone(a, zone));
      const loc = p.get("locality") || (isLoc ? qp : "");
      const t = p.get("type") || "";
      const b = p.get("budget") || "";
      const q: Query = {
        city,
        zone,
        locality: (areas[city] ?? []).some((a) => a.name === loc && inZone(a, zone)) ? loc : "",
        type: TYPES.includes(t) ? t : "",
        bhk: BHKS.some((o) => o.value === p.get("bhk")) ? (p.get("bhk") as string) : "",
        budget: BUDGETS.some(([v]) => v === b) ? b : "",
        text: isLoc && !p.get("locality") ? "" : qp,
      };
      setQuery(q);
      setDraft(q);
      setTextInput(q.text);
      setSort(SORTS.some(([v]) => v === p.get("sort")) ? (p.get("sort") as string) : "recommended");
      setReady(true);
    },
    [cities, zones, areas],
  );

  // Filter + sort
  const inQueryZone = new Set(areasOf(query).map((a) => a.name));
  const range = query.budget ? query.budget.split("-") : null;
  const min = range ? parseFloat(range[0] || "0") : 0;
  const max = range && range[1] ? parseFloat(range[1]) : Infinity;
  const matches = (l: Listing) =>
    l.city === query.city &&
    (!query.zone || inQueryZone.has(l.locality)) &&
    (!query.locality || l.locality === query.locality) &&
    (!query.type || l.type === query.type) &&
    (!query.bhk || (query.bhk === "4" ? l.bhk >= 4 : String(l.bhk) === query.bhk)) &&
    (!range || (l.price >= min && l.price < max)) &&
    matchesKeywords(l, query.text);
  const shown = listings.filter(matches);
  const ordered = [...shown];
  if (sort === "price-asc") ordered.sort((a, b) => a.price - b.price);
  else if (sort === "price-desc") ordered.sort((a, b) => b.price - a.price);
  else if (sort === "newest") ordered.sort((a, b) => b.posted.localeCompare(a.posted));
  else if (sort === "area-desc") ordered.sort((a, b) => b.area - a.area);
  const hiddenOnes = listings.filter((l) => !matches(l));

  useEffect(() => {
    if (!ready) return;
    const p = new URLSearchParams();
    if (query.city !== defaultCity) p.set("city", query.city);
    if (query.zone) p.set("zone", query.zone);
    if (query.locality) p.set("locality", query.locality);
    if (query.type) p.set("type", query.type);
    if (query.bhk) p.set("bhk", query.bhk);
    if (query.budget) p.set("budget", query.budget);
    if (query.text) p.set("q", query.text);
    if (sort !== "recommended") p.set("sort", sort);
    lastWritten.current = writeQuery(p);
    if (firstRun.current) firstRun.current = false;
    else animateIn(gridRef.current);
  }, [ready, defaultCity, query, sort]);

  // Typing lists matching homes under the bar (like the home page); Enter or "See all" applies the words to the grid
  const [suggest, setSuggest] = useState(false);
  const typed = textInput.trim();
  const found = typed ? listings.filter((l) => matchesKeywords(l, typed)) : [];
  const applyText = (e?: FormEvent) => {
    e?.preventDefault();
    setQuery((q) => ({ ...q, text: typed }));
    setReady(true);
    setSuggest(false);
  };

  const search = (e: FormEvent) => {
    e.preventDefault();
    setQuery({ ...draft, text: textInput.trim() });
    setReady(true);
    // On phones this puts the menus and keyboard away so the results can be seen
    (document.activeElement as HTMLElement | null)?.blur();
  };

  const reset = () => {
    setQuery(blank(defaultCity));
    setDraft(blank(defaultCity));
    setTextInput("");
    setSort("recommended");
    setReady(true);
  };

  return (
    <>
      <UrlParams onChange={onParams} />
      <div className="filter-bar filter-bar--search">
        <div className="container">
          <div className="prop-bar" role="search" aria-label="Search properties">
            <form className="prop-bar__form" onSubmit={applyText} onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setSuggest(false)}>
            <label className="prop-bar__field">
              <Icon name="search" className="icon--sm" />
              <input
                type="search"
                value={textInput}
                onChange={(e) => {
                  setTextInput(e.target.value);
                  setSuggest(true);
                }}
                onFocus={() => setSuggest(true)}
                onKeyDown={(e) => e.key === "Escape" && setSuggest(false)}
                placeholder="Search by project, developer or locality"
                aria-label="Search by project, developer or locality"
                autoComplete="off"
                enterKeyHint="search"
              />
            </label>
            {suggest && typed ? (
              <div className="prop-bar__suggest hero-search-card__results" aria-live="polite" onPointerDown={(e) => e.preventDefault()} onMouseDown={(e) => e.preventDefault()}>
                {found.length ? (
                  <>
                    <ul>
                      {found.slice(0, 5).map((l) => (
                        <li key={l.slug}>
                          <a href={listingPath(l)}>
                            {l.images[0] ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img className="hero-search-card__thumb" src={photoUrl(l.images[0].id, 240, [4, 3], 65)} alt="" loading="lazy" width={96} height={72} />
                            ) : (
                              <span className="hero-search-card__thumb" aria-hidden="true" />
                            )}
                            <b>{l.project ?? l.title}</b>
                            <span>
                              {l.locality}
                              {l.developer ? ` · ${l.developer}` : ""}
                            </span>
                            <em>{l.price_label}</em>
                          </a>
                        </li>
                      ))}
                    </ul>
                    <button type="submit" className="hero-search-card__all">
                      See all {found.length} {found.length === 1 ? "match" : "matches"}
                    </button>
                  </>
                ) : (
                  <p>No homes match “{typed}” yet. Try a locality or developer name.</p>
                )}
              </div>
            ) : null}
            </form>
            <button
              className={`prop-bar__filter${filtersOpen ? " is-open" : ""}`}
              type="button"
              aria-expanded={filtersOpen}
              aria-controls="prop-filters"
              onClick={() => setFiltersOpen((o) => !o)}
            >
              <Icon name="sort" className="icon--sm" />
              <span>Filters</span>
              {filterCount ? <b className="prop-bar__count">{filterCount}</b> : null}
            </button>
          </div>
          <div className={`prop-filters${filtersOpen ? " is-open" : ""}`}>
            <div className="prop-filters__inner">
                        <form className="prop-search" id="prop-filters" role="group" aria-label="Filters" onSubmit={search}>
            <Dropdown
              className="dd--field"
              label="City"
              emptyValue={defaultCity}
              value={draft.city}
              onChange={(city) => setDraft((d) => ({ ...d, city, zone: "", locality: "" }))}
              options={cities.map((c) => ({ value: c, label: c }))}
            />
            <Dropdown
              className="dd--field"
              label="Zone"
              value={draft.zone}
              // Keep the locality only if it's in the new zone
              onChange={(zone) =>
                setDraft((d) => ({ ...d, zone, locality: (areas[d.city] ?? []).some((a) => a.name === d.locality && inZone(a, zone)) ? d.locality : "" }))
              }
              options={[{ value: "", label: "All zones" }, ...zones.map((z) => ({ value: z, label: z }))]}
            />
            <Dropdown
              className="dd--field"
              label="Locality"
              value={draft.locality}
              // Choosing a locality selects its zone (keeping the current one if the locality falls in several)
              onChange={(locality) =>
                setDraft((d) => {
                  const zs = (areas[d.city] ?? []).find((a) => a.name === locality)?.zones ?? [];
                  return { ...d, locality, zone: zs.length && !zs.includes(d.zone) ? zs[0] : d.zone };
                })
              }
              options={[{ value: "", label: "All localities" }, ...areasOf(draft).map((a) => ({ value: a.name, label: a.name }))]}
            />
            <Dropdown
              className="dd--field"
              label="Property type"
              value={draft.type}
              onChange={(type) => setDraft((d) => ({ ...d, type }))}
              options={[{ value: "", label: "All types" }, ...TYPES.map((t) => ({ value: t, label: t }))]}
            />
            <Dropdown className="dd--field" label="Bedrooms" value={draft.bhk} onChange={(bhk) => setDraft((d) => ({ ...d, bhk }))} options={BHKS} />
            <Dropdown
              className="dd--field"
              label="Budget"
              value={draft.budget}
              onChange={(budget) => setDraft((d) => ({ ...d, budget }))}
              options={BUDGETS.map(([v, l]) => ({ value: v, label: l }))}
            />
            <button className="prop-search__go" type="submit">
              <Icon name="search" className="icon--sm" />
              <span>Apply filters</span>
            </button>
          </form>
            </div>
          </div>
        </div>
      </div>
      <section className="section" style={{ paddingTop: "clamp(28px,4vw,44px)", paddingBottom: "clamp(16px,2.5vw,28px)" }}>
        <div className="container">
          <div className="results-bar">
            <div className="results-bar__meta">
              <p className="results-meta" aria-live="polite">
                <b>{shown.length}</b> {shown.length === 1 ? "property" : "properties"}
              </p>
              {activeCount ? (
                <button className="btn-reset" type="button" onClick={reset}>
                  <Icon name="x" className="icon--sm" /> Clear filters
                </button>
              ) : null}
            </div>
            <Dropdown
              label="Sort by"
              icon="sort"
              width={168}
              className="dd--inline"
              emptyValue="recommended"
              value={sort}
              onChange={(v) => {
                setSort(v);
                setReady(true);
              }}
              options={SORTS.map(([v, l]) => ({ value: v, label: l }))}
            />
          </div>
          <div className="card-grid card-grid--3" ref={gridRef}>
            {ordered.map((l, i) => (
              <ListingCard key={l.slug} l={l} eager={i < 3} />
            ))}
            {hiddenOnes.map((l) => (
              <ListingCard key={l.slug} l={l} hidden />
            ))}
          </div>
          {shown.length === 0 ? (
            <div className="empty-state">
              <span className="icon-wrap">
                <Icon name="search" />
              </span>
              <h2 className="h4">Nothing matches — yet</h2>
              <p className="muted" style={{ maxWidth: "46ch" }}>
                New homes come to our advisors before they’re listed. Share your brief and we’ll send matches within 48 hours.
              </p>
              <div className="btn-row" style={{ justifyContent: "center" }}>
                <button className="btn btn--outline" type="button" onClick={reset}>
                  Clear filters
                </button>
                <Link className="btn" href="/contact-us/?type=buy">
                  Share your brief
                </Link>
              </div>
            </div>
          ) : null}
        </div>
      </section>
    </>
  );
}
