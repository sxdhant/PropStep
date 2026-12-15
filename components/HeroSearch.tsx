"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import Dropdown, { type DropdownOption } from "./Dropdown";
import Icon from "./Icon";
import ZoneMap from "./ZoneMap";
import { EmbossedSearch } from "./ui/embossed-search";
import { matchesKeywords } from "@/lib/keywords";
import { listingPath } from "@/lib/format";
import { photoUrl } from "@/lib/img";
import type { Listing } from "@/lib/types";
import { BUDGETS, PROPERTY_TYPES } from "@/lib/budgets";

/** A Bengaluru area to search by, and the zones it falls in */
type Area = { name: string; zones: string[] };
type Props = { zones: string[]; areas: Area[]; counts: Record<string, number>; listings: Listing[] };

const TYPE_OPTIONS: DropdownOption[] = [{ value: "", label: "All types" }, ...PROPERTY_TYPES.map((t) => ({ value: t, label: t }))];
const PRICE_OPTIONS: DropdownOption[] = BUDGETS.map(([value, label]) => ({ value, label: value ? label : "Any price" }));
const inZone = (a: Area, zone: string) => !zone || a.zones.includes(zone);

/**
 * The white search card on the hero photograph: Zone, Location (in that zone), Property type, Price range and Search,
 * which opens /properties/ filtered by them. With it, the Bengaluru zone map beside the tagline, which shares the Zone:
 * tap a zone there to choose it here, and the zone chosen here shows on the map. (Two grid items of .hero__content.)
 */
export default function HeroSearch({ zones, areas, counts, listings }: Props) {
  const router = useRouter();
  const [zone, setZone] = useState("");
  const [location, setLocation] = useState("");
  const [type, setType] = useState("");
  const [price, setPrice] = useState("");
  // The keyword search: while it is open the other fields step aside and matching homes list below
  const [kwOpen, setKwOpen] = useState(false);
  const [kw, setKw] = useState("");
  // Phones: a long bar above the four fields takes the place of the round embossed button
  const [longFocus, setLongFocus] = useState(false);
  const [longText, setLongText] = useState("");
  // `searching` outlasts `kwOpen` by the close animation, so the card keeps its layout while the bar shrinks back
  const [searching, setSearching] = useState(false);
  const [shownKw, setShownKw] = useState("");
  const closeTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const setKwOpenChange = (open: boolean) => {
    clearTimeout(closeTimer.current);
    setKwOpen(open);
    if (open) setSearching(true);
    else closeTimer.current = setTimeout(() => setSearching(false), 440);
  };
  useEffect(() => () => clearTimeout(closeTimer.current), []);
  const typed = (longFocus || longText ? longText : kw).trim();
  const showPanel = (kwOpen || longFocus) && !!typed;
  if (typed && typed !== shownKw) setShownKw(typed); // the results stay up while the panel folds away
  const found = shownKw ? listings.filter((l) => matchesKeywords(l, shownKw)) : [];
  // On the phone the Zone field opens this popup map instead of its dropdown menu (the map beside the
  // tagline is hidden there too, in CSS): see the onClickCapture below the Zone field.
  const [mapOpen, setMapOpen] = useState(false);
  const mapDialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = mapDialog.current;
    if (mapOpen && d && !d.open) d.showModal();
  }, [mapOpen]);
  const closeMap = () => {
    mapDialog.current?.close();
    setMapOpen(false);
  };

  const chooseZone = (z: string) => {
    setZone(z);
    // Keep the location only if it's in the new zone
    if (location && !areas.some((a) => a.name === location && inZone(a, z))) setLocation("");
  };

  // Choosing a location selects its zone (keeping the current one if the location falls in several)
  const chooseLocation = (name: string) => {
    setLocation(name);
    const zs = areas.find((a) => a.name === name)?.zones ?? [];
    if (zs.length && !zs.includes(zone)) setZone(zs[0]);
  };

  const locations: DropdownOption[] = [{ value: "", label: "All locations" }, ...areas.filter((a) => inZone(a, zone)).map((a) => ({ value: a.name, label: a.name }))];

  // Bengaluru is the search's only city, so it needs no parameter
  const params = new URLSearchParams();
  if (zone) params.set("zone", zone);
  if (location) params.set("locality", location);
  if (type) params.set("type", type);
  if (price) params.set("budget", price);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const qs = params.toString();
    router.push(`/properties/${qs ? `?${qs}` : ""}`);
  };

  return (
    <>
      <div className="hero__map" data-reveal="" style={{ "--delay": "260ms" } as CSSProperties}>
        <ZoneMap zones={zones} value={zone} onChange={chooseZone} counts={counts} />
      </div>
      {/* First in, as the photo settles, so the search is there at first sight */}
      <div className="hero__find" data-reveal="" style={{ "--delay": "120ms" } as CSSProperties}>
        <div className={`hero-search-card${searching ? " is-searching" : ""}${longFocus && longText.trim() ? " is-typing" : ""}`}>
        <form
          className="hero-search-card__long"
          role="search"
          aria-label="Search by project, developer or locality"
          onSubmit={(e) => {
            e.preventDefault();
            if (longText.trim()) router.push(`/properties/?q=${encodeURIComponent(longText.trim())}`);
          }}
          onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setLongFocus(false)}
        >
          <Icon name="search" className="icon--sm" />
          <input
            type="search"
            value={longText}
            onChange={(e) => setLongText(e.target.value)}
            onFocus={() => setLongFocus(true)}
            placeholder="Search project, developer or locality"
            aria-label="Search by project, developer or locality"
            autoComplete="off"
            enterKeyHint="search"
          />
        </form>
        <section className="hero-search-card__kw">
          <EmbossedSearch
            label="Search by project, developer or locality"
            placeholder="Search project, developer or locality"
            onSearch={(q) => router.push(`/properties/?q=${encodeURIComponent(q)}`)}
            onOpenChange={setKwOpenChange}
            onQueryChange={setKw}
          />
        </section>
        <form
          className="hero-search"
          action="/properties/"
          method="get"
          role="search"
          aria-label="Property search"
          onSubmit={submit}
          // Below 900px (CSS), tapping the Zone field opens the zone map popup instead of its own dropdown menu —
          // caught here, before the dropdown button's own click handler, so the grid/CSS around the fields
          // (dividers, menu alignment, all keyed to each field's position) stays exactly as it was.
          onClickCapture={(e) => {
            if (window.innerWidth >= 900) return;
            if (!(e.target as Element).closest(".hero-search__zone")) return;
            e.preventDefault();
            e.stopPropagation();
            setMapOpen(true);
          }}
        >
          <Dropdown
            className="dd--field hero-search__zone"
            label="Zone"
            icon="compass"
            value={zone}
            options={[{ value: "", label: "All zones" }, ...zones.map((z) => ({ value: z, label: z }))]}
            onChange={chooseZone}
          />
          <Dropdown className="dd--field" label="Location" icon="pin" search="Search location…" value={location} options={locations} onChange={chooseLocation} />
          <Dropdown className="dd--field" label="Property type" icon="building" value={type} options={TYPE_OPTIONS} onChange={setType} />
          <Dropdown className="dd--field" label="Price range" icon="rupee" value={price} options={PRICE_OPTIONS} onChange={setPrice} />
          {[...params].map(([name, value]) => (
            <input key={name} type="hidden" name={name} value={value} />
          ))}
          <button className="hero-search__go" type="submit">
            <Icon name="search" className="icon--sm" />
            <span>Search</span>
          </button>
        </form>
        <div className={`hero-search-card__panel${showPanel ? " is-open" : ""}`} aria-hidden={!showPanel} onPointerDown={(e) => e.preventDefault()} onMouseDown={(e) => e.preventDefault()}>
          <div className="hero-search-card__results" aria-live="polite">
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
                <a className="hero-search-card__all" href={`/properties/?q=${encodeURIComponent(shownKw)}`}>
                  See all {found.length} {found.length === 1 ? "match" : "matches"}
                </a>
              </>
            ) : (
              <p>No homes match “{shownKw}” yet. Try a locality or developer name.</p>
            )}
          </div>
        </div>
        </div>
      </div>
      <dialog
        ref={mapDialog}
        className="zone-map-modal"
        aria-label="Choose a Bengaluru zone"
        onClose={() => setMapOpen(false)}
        onClick={(e) => e.target === mapDialog.current && closeMap()}
      >
        <button type="button" className="wa-modal__x" onClick={closeMap} aria-label="Close">
          ×
        </button>
        <ZoneMap zones={zones} value={zone} onChange={chooseZone} counts={counts} />
        {zone && (
          <button type="button" className="zone-map-modal__confirm" onClick={closeMap} aria-label="Confirm zone">
            <Icon name="chevron-right" className="icon--sm" />
          </button>
        )}
      </dialog>
    </>
  );
}
