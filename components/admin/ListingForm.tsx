"use client";

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { badgeList, canonicalType, DEFAULT_BADGES, type BadgeDef, PROPERTY_TYPES } from "@/lib/budgets";
import IconSelect from "./IconSelect";
import MultiSelect from "./MultiSelect";
import Select from "./Select";
import { fmtPriceLabel, inrShort } from "@/lib/format";
import { Alert, api, Field, Problems, uploadImage, useLoad } from "./ui";
import LocationPicker from "./LocationPicker";
import { listingPath } from "@/lib/format";

type Img = { id: string; alt: string };
type PlaceRow = { icon: string; place: string; time: string };
type AmenityRow = { icon: string; label: string };
/** manual: the price was typed by hand, so the rate no longer recalculates it */
type UnitRow = { label: string; area: string; price: string; manual: boolean; floorplan: string };
const blankUnit: UnitRow = { label: "", area: "", price: "", manual: false, floorplan: "" };
type State = {
  slug: string; title: string; type: string; intent: string; developer: string; project: string; advisorKey: string;
  developerLogo: string;
  city: string; locality: string; localitySlug: string; status: "DRAFT" | "PUBLISHED";
  hotSelling: boolean; handpicked: boolean;
  pricePerSqft: string; priceTouched: boolean; labelTouched: boolean; mapUrl: string; latitude: string; longitude: string;
  price: string; priceLabel: string; units: string; totalArea: string; towers: string; structure: string; areaMin: string; areaMax: string; configs: string;
  possession: string; rera: string; badges: string[]; connectingRoad: string; floorplan: string; masterPlan: string; postedAt: string;
  summary: string; description: string; notes: string[]; features: string[]; images: Img[];
  unitRows: UnitRow[]; amenityRows: AmenityRow[]; placeRows: PlaceRow[];
};

const blank: State = {
  slug: "", title: "", type: "Apartment", intent: "buy", developer: "", developerLogo: "", project: "", advisorKey: "", city: "Bengaluru", locality: "", localitySlug: "", status: "DRAFT",
  hotSelling: false, handpicked: false,
  pricePerSqft: "", priceTouched: false, labelTouched: false, mapUrl: "", latitude: "", longitude: "",
  price: "", priceLabel: "", units: "", totalArea: "", towers: "", structure: "", areaMin: "", areaMax: "", configs: "",
  possession: "", rera: "", badges: [], connectingRoad: "", floorplan: "", masterPlan: "", postedAt: "",
  summary: "", description: "", notes: [], features: [], images: [], unitRows: [], amenityRows: [], placeRows: [],
};

const MAX_PHOTOS = 10;
const num = (s: string) => (s.trim() === "" ? undefined : Number(s));
const n = (v: string) => (v.trim() === "" ? NaN : Number(v));

/**
 * Keeps the price fields in step: the price is the rate x the smallest size, each price-list row is the rate x its size,
 * and "Price shown as" follows the price (₹1.53 Cr). Anything typed by hand is left alone until its box is emptied.
 */
function recalc(p: State): State {
  const rate = n(p.pricePerSqft);
  const out = { ...p };
  if (rate > 0) {
    // the smallest size, or failing that the smallest size in the price list
    const sizes = p.unitRows.map((r) => n(r.area)).filter((x) => x > 0);
    const a = n(p.areaMin) > 0 ? n(p.areaMin) : sizes.length ? Math.min(...sizes) : NaN;
    if ((!p.priceTouched || p.price.trim() === "") && a > 0) out.price = String(Math.round(a * rate));
    out.unitRows = p.unitRows.map((r) => (!r.manual && n(r.area) > 0 ? { ...r, price: String(Math.round(n(r.area) * rate)) } : r));
  }
  if (!p.labelTouched) out.priceLabel = n(out.price) > 0 ? inrShort(n(out.price)) : "";
  return out;
}
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 100);

/**
 * The form state as the API wants it, plus the problems found in the price list, amenities and places.
 * `lenient` (drafts) saves what is complete and leaves unfinished rows out; they are still reported in `bad` so they can be marked.
 */
function buildBody(f: State, status: State["status"], lenient = false) {
  const bad: Record<string, string> = {};
  /** keeps the rows worth saving; each row's problems are reported under its own position in the form */
  const check = <T,>(rows: T[], used: (r: T) => boolean, test: (r: T, i: number) => number) => {
    const keep: T[] = [];
    rows.forEach((r, i) => {
      if (!used(r)) return;
      if (test(r, i) === 0 || !lenient) keep.push(r);
    });
    return keep;
  };
  // Price list rows: skip empty ones, ask for every column in the rest
  const rows = check(f.unitRows, (r) => !!(r.label.trim() || r.area.trim() || r.price.trim()), (r, i) => {
    const before = Object.keys(bad).length;
    if (!r.label.trim()) bad[`unitTypes.${i}.label`] = "Describe the unit type, e.g. 3 BHK Apartment";
    if (!(Number(r.area) >= 1)) bad[`unitTypes.${i}.area`] = r.area.trim() ? "Enter a number" : "Fill this in, or remove the row";
    if (!r.price.trim()) bad[`unitTypes.${i}.price`] = "Enter the price, or set the price per sq ft in Configuration";
    else if (!(Number(r.price) >= 1)) bad[`unitTypes.${i}.price`] = "Enter a number";
    return Object.keys(bad).length - before;
  });
  const unitTypes = rows.length
    ? rows.map((r) => ({
        label: r.label.trim(),
        area: Number(r.area),
        price: Number(r.price),
        ...(r.floorplan ? { floorplan: r.floorplan } : {}),
      }))
    : undefined;
  const amenityList = check(f.amenityRows, (r) => !!(r.icon || r.label.trim()), (r, i) => {
    const before = Object.keys(bad).length;
    if (!r.icon) bad[`amenities.${i}.icon`] = "Choose an icon";
    if (!r.label.trim()) bad[`amenities.${i}.label`] = "Write the amenity name";
    return Object.keys(bad).length - before;
  });
  const amenities = amenityList.length ? amenityList.map((r) => ({ icon: r.icon, label: r.label.trim() })) : undefined;
  const placeList = check(f.placeRows, (r) => !!(r.icon || r.place.trim() || r.time.trim()), (r, i) => {
    const before = Object.keys(bad).length;
    if (!r.icon) bad[`connectivity.${i}.icon`] = "Choose an icon";
    if (!r.place.trim()) bad[`connectivity.${i}.place`] = "Write the place name";
    if (!r.time.trim()) bad[`connectivity.${i}.time`] = "Add the travel time";
    return Object.keys(bad).length - before;
  });
  const connectivity = placeList.length ? placeList.map((r) => ({ icon: r.icon, place: r.place.trim(), time: r.time.trim() })) : undefined;

  const body = {
    slug: f.slug, title: f.title, type: f.type, intent: f.intent, developer: f.developer, developerLogo: f.developerLogo || undefined, project: f.project, advisorKey: f.advisorKey,
    city: f.city, locality: f.locality, localitySlug: f.localitySlug, status,
    hotSelling: f.hotSelling, handpicked: f.handpicked,
    pricePerSqft: num(f.pricePerSqft) ? Math.round(Number(f.pricePerSqft)) : undefined, mapUrl: f.mapUrl.trim() || undefined,
    latitude: num(f.latitude), longitude: num(f.longitude),
    price: num(f.price), priceLabel: f.priceLabel, units: num(f.units), totalArea: num(f.totalArea) != null && Number(f.totalArea) > 0 ? `${Number(f.totalArea).toFixed(1)} Acres` : "", towers: num(f.towers), structure: f.structure,
    areaMin: num(f.areaMin), areaMax: num(f.areaMax),
    configs: f.configs.trim() ? (f.configs.match(/\d+/g) ?? []).map(Number) : undefined,
    possession: f.possession, rera: f.rera, badge: f.badges.join(", "), connectingRoad: f.connectingRoad, floorplan: f.floorplan, masterPlan: f.masterPlan,
    postedAt: f.postedAt || undefined, summary: f.summary, description: f.description,
    features: f.features, notes: f.notes.map((s) => s.trim()).filter(Boolean), images: f.images, unitTypes, amenities, connectivity,
  };
  return { body, bad };
}

type Auto = { kind: "idle" } | { kind: "saving" } | { kind: "saved"; at: Date; problems: number } | { kind: "local"; msg: string } | { kind: "error"; msg: string };
const LOCAL_KEY = (id?: string) => `propstep:listing-draft:${id ?? "new"}`;
const readLocal = (id?: string): { f: State; slugTouched: boolean; at: number; unsaved?: boolean } | null => {
  try {
    const v = JSON.parse(localStorage.getItem(LOCAL_KEY(id)) ?? "null");
    return v && v.f && typeof v.at === "number" ? v : null;
  } catch {
    return null;
  }
};
const clearLocal = (id?: string) => {
  try {
    localStorage.removeItem(LOCAL_KEY(id));
  } catch {}
};


export default function ListingForm({ id }: { id?: string }) {
    const [f, setF] = useState<State>(blank);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [top, setTop] = useState<{ error?: string; ok?: string }>({});
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState("");
  const [photoErrors, setPhotoErrors] = useState<string[]>([]);
  const [resolving, setResolving] = useState(false);
  const [resolveMsg, setResolveMsg] = useState<{ ok?: string; error?: string }>({});
  const [slugTouched, setSlugTouched] = useState(!!id);
  const [auto, setAuto] = useState<Auto>({ kind: "idle" });
  const [restored, setRestored] = useState<Date | null>(null);
  /** the saved listing's id: the one being edited, or the one auto-save created for a new listing */
  const idRef = useRef(id);
  const fRef = useRef(f);
  fRef.current = f;
  const slugTouchedRef = useRef(slugTouched);
  slugTouchedRef.current = slugTouched;
  /** the form as last saved or loaded; null until a listing being edited has loaded */
  const baseline = useRef<string | null>(id ? null : JSON.stringify(blank));
  const saving = useRef(false);
  const queued = useRef(false);
  /** the saved copy lacks something typed (a field with a problem): keep the browser copy to bring it back */
  const unsaved = useRef(false);
  const scrollToError = useRef(false);

  const existing = useLoad<{ listing: Record<string, unknown> }>(id ? `/api/admin/listings/${id}` : null);
  const advisors = useLoad<{ items: { key: string; name: string }[] }>("/api/admin/advisors");
  const localities = useLoad<{ items: { slug: string; name: string }[] }>("/api/admin/localities");
  const badgeSetting = useLoad<{ value: BadgeDef[] }>("/api/admin/site/badges");
  const badgeDefs = Array.isArray(badgeSetting.data?.value) ? badgeSetting.data.value : DEFAULT_BADGES;

  useEffect(() => {
    const l = existing.data?.listing;
    if (!l) return;
    const s = (k: string) => String(l[k] ?? "");
    const loaded: State = {
      slug: s("slug"), title: s("title"), type: canonicalType(s("type")), intent: s("intent") || "buy", developer: s("developer"), developerLogo: s("developerLogo"), project: s("project"), advisorKey: s("advisorKey"),
      city: s("city"), locality: s("locality"), localitySlug: s("localitySlug"), status: l.status as State["status"],
      hotSelling: l.hotSelling === true, handpicked: l.handpicked === true,
      pricePerSqft: s("pricePerSqft"), mapUrl: s("mapUrl"), latitude: s("latitude"), longitude: s("longitude"),
      // a price that is there but isn't rate x size was typed by hand; an empty price is still free to be calculated
      priceTouched: Number(l.price) > 0 && !(Number(l.pricePerSqft) > 0 && Number(l.price) === Math.round(Number(s("areaMin") || s("area")) * Number(l.pricePerSqft))),
      labelTouched: !!l.priceLabel && Number(l.price) > 0 && fmtPriceLabel(String(l.priceLabel)) !== inrShort(Number(l.price)),
      price: Number(l.price) ? s("price") : "", priceLabel: s("priceLabel"), units: s("units"), totalArea: (s("totalArea").match(/[\d.]+/)?.[0] ?? ""), towers: s("towers"), structure: s("structure"), areaMin: s("areaMin") || s("area"),
      areaMax: s("areaMax"), configs: (((l.configs as number[]) ?? []).length ? (l.configs as number[]) : Number(l.bhk) ? [Number(l.bhk)] : []).join(", "),
      possession: s("possession"), rera: s("rera"), badges: badgeList(s("badge")), connectingRoad: s("connectingRoad"),
      floorplan: s("floorplan"), masterPlan: s("masterPlan"), postedAt: s("postedAt"), summary: s("summary"), description: s("description"),
      notes: (l.notes as string[]) ?? [], features: (l.features as string[]) ?? [], images: (l.images as Img[]) ?? [],
      unitRows: ((l.unitTypes as { label?: string; bhk: number; area: number; price: number; psf?: number; floorplan?: string }[]) ?? []).map((u) => ({
        label: u.label || `${u.bhk} BHK ${s("type")}`.trim(), area: String(u.area), price: String(u.price), floorplan: u.floorplan ?? "",
        manual: !(Number(l.pricePerSqft) > 0 && u.price === Math.round(u.area * Number(l.pricePerSqft))),
      })),
      amenityRows: ((l.amenities as AmenityRow[]) ?? []).map((a) => ({ icon: a.icon, label: a.label })),
      placeRows: ((l.connectivity as PlaceRow[]) ?? []).map((c) => ({ icon: c.icon, place: c.place, time: c.time })),
    };
    baseline.current = JSON.stringify(loaded);
    // Changes kept on this device that never reached the server (e.g. the connection dropped) win over the saved copy
    const kept = readLocal(id);
    if (kept && (kept.unsaved || kept.at > Date.parse(String(l.updatedAt))) && JSON.stringify(kept.f) !== baseline.current) {
      setF(kept.f);
      setRestored(new Date(kept.at));
    } else setF(loaded);
  }, [existing.data, id]);

  // A new listing: bring back what was being typed when the page was closed
  useEffect(() => {
    if (id) return;
    const kept = readLocal();
    if (!kept || JSON.stringify(kept.f) === JSON.stringify(blank)) return;
    setF(kept.f);
    setSlugTouched(kept.slugTouched);
    setRestored(new Date(kept.at));
  }, [id]);

  /** Keep the draft: on this device, and in the Drafts list. Whatever is filled in is saved; fields with a problem are marked in red. */
  async function autosave() {
    if (saving.current) {
      queued.current = true;
      return;
    }
    const cur = fRef.current;
    const json = JSON.stringify(cur);
    // a live listing only changes when it is saved on purpose
    if (cur.status === "PUBLISHED") return setAuto({ kind: "local", msg: "Changes kept on this device. Press “Save & keep live” to update the live listing." });
    saving.current = true;
    setAuto({ kind: "saving" });
    const { body, bad } = buildBody(cur, "DRAFT", true);
    const r = await api<{ listing: { id: string }; fieldWarnings?: Record<string, string> }>(idRef.current ? `/api/admin/listings/${idRef.current}` : "/api/admin/listings", { method: idRef.current ? "PATCH" : "POST", body }).catch(() => null);
    saving.current = false;
    if (r?.ok) {
      baseline.current = json;
      const problems = { ...bad, ...r.data.fieldWarnings };
      unsaved.current = Object.keys(problems).length > 0;
      if (unsaved.current) writeLocal();
      else clearLocal(idRef.current);
      setErrors(problems);
      if (!idRef.current) {
        idRef.current = r.data.listing.id;
        // Point the address bar at the saved draft without reloading the page, so typing isn't interrupted
        window.history.replaceState(null, "", `/admin/listings/${idRef.current}/`);
      }
      setAuto({ kind: "saved", at: new Date(), problems: Object.keys(problems).length });
    } else {
      if (r?.data.errors) setErrors(r.data.errors);
      const e = r?.data.errors ? Object.values(r.data.errors)[0] : r?.data.error;
      setAuto({ kind: "error", msg: `Kept on this device, but not saved to Drafts yet${e ? `: ${e}` : " (no connection)"}` });
    }
    if (queued.current) {
      queued.current = false;
      if (JSON.stringify(fRef.current) !== json) void autosave();
    }
  }

  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const writeLocal = () => {
    try {
      localStorage.setItem(LOCAL_KEY(idRef.current), JSON.stringify({ f: fRef.current, slugTouched: slugTouchedRef.current, at: Date.now(), unsaved: unsaved.current }));
    } catch {}
  };
  // Auto-save a moment after the last change
  useEffect(() => {
    if (baseline.current === null || JSON.stringify(f) === baseline.current) return;
    writeLocal();
    clearTimeout(timer.current);
    timer.current = setTimeout(autosave, 1500);
    return () => clearTimeout(timer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [f]);
  // Closing the tab or switching away must not lose the last few keystrokes
  useEffect(() => {
    const flush = () => {
      if (baseline.current !== null && JSON.stringify(fRef.current) !== baseline.current) writeLocal();
    };
    const hidden = () => document.visibilityState === "hidden" && flush();
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", hidden);
    };
  }, []);

  // Bring the first field with a problem into view
  useEffect(() => {
    if (scrollToError.current && Object.keys(errors).length) {
      scrollToError.current = false;
      document.querySelector(".has-error")?.scrollIntoView({ block: "center", behavior: "smooth" });
    }
  }, [errors]);

  const set = <K extends keyof State>(k: K, v: State[K]) => setF((p) => ({ ...p, [k]: v }));
  const bind = (k: keyof State) => ({
    id: k,
    name: k,
    value: f[k] as string,
    onChange: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => set(k, e.target.value as never),
  });
  /** the error for a field, including errors on its parts (e.g. "configs.1" belongs to the "configs" field) */
  const err = (k: string) => errors[k] ?? Object.entries(errors).find(([e]) => e.startsWith(`${k}.`))?.[1];
  /** errors under a nested path, e.g. "unitTypes.0.price" -> shown below the JSON box */
  const nested = (prefix: string) =>
    Object.entries(errors)
      .filter(([k]) => k.startsWith(`${prefix}.`) || k === prefix)
      .map(([k, v]) => `${k.replace(/\.(\d+)/g, (_, n) => ` #${Number(n) + 1}`)}: ${v}`)
      .join(" · ");

  /** Looks up the coordinates for the map link currently typed in the form. Fills the lat/lng fields with the
   *  result for the admin to review and save — never saves on its own. */
  async function resolveCoordinates() {
    if (!f.mapUrl.trim()) return setResolveMsg({ error: "Paste a Google Maps link above first." });
    setResolving(true);
    setResolveMsg({});
    const r = await api<{ latitude: number; longitude: number }>("/api/admin/resolve-coordinates", { method: "POST", body: { url: f.mapUrl } }).catch(() => null);
    setResolving(false);
    if (!r?.ok) return setResolveMsg({ error: r?.data.error ?? "Could not resolve that link (no connection)." });
    setF((p) => ({ ...p, latitude: String(r.data.latitude), longitude: String(r.data.longitude) }));
    setResolveMsg({ ok: `Found: ${r.data.latitude.toFixed(5)}, ${r.data.longitude.toFixed(5)}` });
  }

  async function uploadLogo(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setPhotoErrors([]);
    setUploading("Uploading logo…");
    const r = await uploadImage(file, { logo: true }).catch(() => ({ url: undefined, error: "network error" }));
    setUploading("");
    if (r.error) setTop({ error: `${file.name}: ${r.error}` });
    else set("developerLogo", r.url!);
  }

  async function upload(e: ChangeEvent<HTMLInputElement>, to: "gallery" | "floorplan" | "masterPlan") {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    const failed: string[] = [];
    setPhotoErrors([]);
    const room = to === "gallery" ? MAX_PHOTOS - f.images.length : files.length;
    if (files.length > room) failed.push(`Only ${Math.max(room, 0)} more photo${room === 1 ? "" : "s"} can be added (the limit is ${MAX_PHOTOS}). The rest were skipped.`);
    for (const [i, file] of files.slice(0, Math.max(room, 0)).entries()) {
      setUploading(`Uploading ${i + 1} of ${Math.min(files.length, Math.max(room, 0))}…`);
      const r = await uploadImage(file).catch(() => ({ url: undefined, error: "network error" }));
      if (r.error) {
        failed.push(`${file.name}: ${r.error}`);
        continue; // one bad file doesn't stop the rest
      }
      if (to === "floorplan") set("floorplan", r.url!);
      else if (to === "masterPlan") set("masterPlan", r.url!);
      else setF((p) => ({ ...p, images: [...p.images, { id: r.url!, alt: `${p.title || "Property"} - photo ${p.images.length + 1}` }] }));
    }
    setUploading("");
    setPhotoErrors(failed);
  }

  /** Upload the floor plan of one price-list row */
  async function uploadUnitPlan(e: ChangeEvent<HTMLInputElement>, i: number) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setPhotoErrors([]);
    setUploading(`Uploading floor plan for row ${i + 1}…`);
    const r = await uploadImage(file).catch(() => ({ url: undefined, error: "network error" }));
    setUploading("");
    if (r.error) return setPhotoErrors([`${file.name}: ${r.error}`]);
    setF((p) => ({ ...p, unitRows: p.unitRows.map((x, j) => (j === i ? { ...x, floorplan: r.url! } : x)) }));
  }

  async function submit(e: FormEvent, status?: State["status"]) {
    e.preventDefault();
    setTop({});
    clearTimeout(timer.current);
    const target = status ?? f.status;
    const { body, bad } = buildBody(f, target, target === "DRAFT");
    // A listing going live must be complete; a draft is saved as it is and the problems are only marked
    if (target === "PUBLISHED" && Object.keys(bad).length) {
      scrollToError.current = true;
      return setErrors(bad);
    }

    setBusy(true);
    // Let an auto-save that is already on its way finish first, so the listing isn't created twice
    while (saving.current) await new Promise((res) => setTimeout(res, 100));
    const listingId = idRef.current;
    const r = await api<{ listing: { id: string }; fieldWarnings?: Record<string, string> }>(listingId ? `/api/admin/listings/${listingId}` : "/api/admin/listings", { method: listingId ? "PATCH" : "POST", body });
    setBusy(false);
    scrollToError.current = true;
    if (!r.ok) {
      setErrors({ ...bad, ...r.data.errors });
      return setTop({ error: r.status === 409 ? r.data.error : Object.keys(r.data.errors ?? {}).length ? "Some fields need attention. They are marked in red below." : r.data.error ?? "Could not save" });
    }
    const problems = { ...bad, ...r.data.fieldWarnings };
    setErrors(problems);
    unsaved.current = Object.keys(problems).length > 0;
    if (unsaved.current) writeLocal();
    else clearLocal(listingId);
    idRef.current = r.data.listing.id;
    // A new listing now has an address of its own; point the address bar at it without reloading, so the page keeps its state
    if (!listingId) window.history.replaceState(null, "", `/admin/listings/${r.data.listing.id}/`);
    baseline.current = JSON.stringify({ ...f, status: body.status });
    setAuto({ kind: "idle" });
    set("status", body.status);
    const attention = unsaved.current ? " Some fields need attention. They are marked in red below." : "";
    if (body.status === "PUBLISHED") setTop({ ok: "Saved. This listing is live on the website." });
    else setTop(unsaved.current ? { error: `Saved as draft.${attention}` } : { ok: "Saved as draft." });
  }

  if (id && existing.loading) return <p className="admin-sub">Loading…</p>;
  if (id && existing.error) return <Problems error={existing.error} />;

  return (
    <form onSubmit={(e) => submit(e)} noValidate>
      <div className="admin-head">
        <h1>{id ? "Edit listing" : "New listing"}</h1>
        <div>
          <a className="a-btn" href="/admin/listings/">
            ← All listings
          </a>
          {idRef.current && f.status === "PUBLISHED" ? (
            <a className="a-btn" href={listingPath(f)} target="_blank" rel="noopener">
              View on website ↗
            </a>
          ) : null}
        </div>
      </div>
      {top.error ? <Alert>{top.error}</Alert> : null}
      {top.ok ? <Alert kind="ok">{top.ok}</Alert> : null}
      {restored ? (
        <Alert kind="ok">
          Your unsaved changes from {restored.toLocaleString()} were brought back.
        </Alert>
      ) : null}

      <section className="a-card">
        <h2>1. Top of the page</h2>
        <p className="sec-where">The title area at the top of the property page, and how the listing appears on cards and in search results.</p>
        <div className="a-grid">
          <Field label="Listing title *" name="title" error={err("title")} wide hint="Used in the browser tab, search results and enquiries">
            <input {...bind("title")} onChange={(e) => { set("title", e.target.value); if (!slugTouched) set("slug", slugify(e.target.value)); }} placeholder="3 BHK apartment, Cedar Court" />
          </Field>
          <Field label="Page address (URL) *" name="slug" error={err("slug")} hint="The end of the page link. Lowercase letters, numbers and hyphens.">
            <input {...bind("slug")} onChange={(e) => { setSlugTouched(true); set("slug", e.target.value); }} />
          </Field>
          <Field label="Badges (tags above the heading)" name="badge" error={err("badge")} hint="Choose any that apply">
            <MultiSelect label="Badges" value={f.badges} onChange={(v) => set("badges", v)} options={badgeDefs.map((b) => b.name)} icons={Object.fromEntries(badgeDefs.flatMap((b) => (b.icon ? [[b.name, b.icon]] : [])))} placeholder="None" />
          </Field>
          <Field label="Developer (small text above the heading)" name="developer" error={err("developer")}><input {...bind("developer")} /></Field>
          <Field label="Developer logo (shown beside the heading)" name="developerLogo" error={err("developerLogo")} hint="A square or wide logo on a plain or transparent background. PNG keeps transparency.">
            <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
              <span className="logo-preview">
                {f.developerLogo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={f.developerLogo} alt="" />
                ) : (
                  <small>No logo</small>
                )}
              </span>
              <span style={{ display: "grid", gap: 8, justifyItems: "start" }}>
                <label className="a-btn sm" style={{ cursor: "pointer" }}>
                  {f.developerLogo ? "Replace logo" : "Upload logo"}
                  <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={uploadLogo} />
                </label>
                {f.developerLogo ? <button type="button" className="a-btn sm danger" onClick={() => set("developerLogo", "")}>Remove logo</button> : null}
              </span>
            </div>
          </Field>
          <Field label="Project name (large heading)" name="project" error={err("project")} hint="Falls back to the title if empty"><input {...bind("project")} /></Field>
          <Field label="Listing category" name="intent" error={err("intent")} hint="Resale and rent listings are not in New projects. Offices, shops, warehouses and showrooms appear on the Commercial page (for sale or for rent), everything else on the Resale page. For rent: type the monthly rent as the price">
            <Select label="Listing category" value={f.intent} onChange={(v) => set("intent", v)} options={[["buy", "New project"], ["resale", "Resale / for sale"], ["rent", "For rent (commercial)"]]} />
          </Field>
          <Field label="Property type *" name="type" error={err("type")}>
            <Select label="Type" value={f.type} onChange={(v) => set("type", v)} options={[...PROPERTY_TYPES, ...(f.type && !PROPERTY_TYPES.includes(f.type) ? [f.type] : [])].map((t) => [t, t] as [string, string])} />
          </Field>
          <Field label="City (shown under the heading) *" name="city" error={err("city")}><input {...bind("city")} /></Field>
          <Field label="Locality (shown under the heading) *" name="locality" error={err("locality")}><input {...bind("locality")} list="locs" /><datalist id="locs">{localities.data?.items.map((l) => <option key={l.slug} value={l.name} />)}</datalist></Field>
          <Field label="Short summary (also shown on cards) *" name="summary" error={err("summary")} wide hint="One or two lines"><textarea {...bind("summary")} style={{ minHeight: 60 }} /></Field>
          <Field label="Full description *" name="description" error={err("description")} wide hint="Shown after the summary in the intro paragraph"><textarea {...bind("description")} style={{ minHeight: 140 }} /></Field>
        </div>
      </section>

      <section className="a-card">
        <h2>2. Photo gallery</h2>
        <p className="sec-where">Shown at the top of the property page, under the title. The first photo is also the cover on property cards.</p>
        {err("images") ? <p className="a-field has-error"><span className="err">{err("images")}</span></p> : null}
        <div className={`photo-slots${err("images") ? " has-error" : ""}`}>
          {Array.from({ length: MAX_PHOTOS }, (_, i) => {
            const im = f.images[i];
            if (!im) {
              return (
                <label className="photo-slot photo-slot--empty" key={`empty-${i}`} aria-label="Add photos">
                  <span className="photo-slot__plus" aria-hidden="true">+</span>
                  <input type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => upload(e, "gallery")} />
                </label>
              );
            }
            const move = (d: number) => setF((p) => { const a = [...p.images]; [a[i + d], a[i]] = [a[i], a[i + d]]; return { ...p, images: a }; });
            return (
              <div className={`photo-slot${err(`images.${i}`) ? " photo-slot--bad" : ""}`} key={im.id + i}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={/^(\/|https?:)/.test(im.id) ? im.id : `https://images.unsplash.com/photo-${im.id}?auto=format&fit=crop&w=300&h=300&q=60`} alt={im.alt} />
                {i === 0 ? <span className="photo-slot__cover">Cover</span> : null}
                <button type="button" className="photo-slot__x" aria-label={`Remove photo ${i + 1}`} onClick={() => setF((p) => ({ ...p, images: p.images.filter((_, j) => j !== i) }))}>×</button>
                <div className="photo-slot__bar">
                  <button type="button" aria-label="Move earlier" disabled={i === 0} onClick={() => move(-1)}>←</button>
                  <button type="button" aria-label="Edit description" title={im.alt} onClick={() => { const v = prompt("Describe this photo (for accessibility and search engines)", im.alt); if (v?.trim()) setF((p) => ({ ...p, images: p.images.map((x, j) => (j === i ? { ...x, alt: v.trim() } : x)) })); }}>✎</button>
                  <button type="button" aria-label="Move later" disabled={i === f.images.length - 1} onClick={() => move(1)}>→</button>
                </div>
                {err(`images.${i}`) ? <span className="photo-slot__err">{err(`images.${i}`)}</span> : null}
              </div>
            );
          })}
        </div>
        {uploading ? <p className="admin-sub" role="status">{uploading}</p> : null}
        {photoErrors.length ? <Alert>{photoErrors.map((m) => <div key={m}>{m}</div>)}</Alert> : null}
        <p style={{ marginTop: 12 }}>
          <button type="button" className="a-btn sm" disabled={f.images.length >= MAX_PHOTOS} onClick={() => { const u = prompt("Paste an https image link"); if (u) setF((p) => ({ ...p, images: [...p.images, { id: u.trim(), alt: `${p.title || "Property"} - photo ${p.images.length + 1}` }] })); }}>
            Add a photo from a link
          </button>
        </p>
        <p className="admin-sub">{f.images.length} of {MAX_PHOTOS} photos. Tap a + block to add (you can pick several at once). The first photo is the cover. JPEG, PNG or WebP, up to 8 MB each.</p>
      </section>

      <section className="a-card">
        <h2>3. Configuration</h2>
        <p className="sec-where">The row of icon tiles under the heading "Configuration" on the property page. Everything here is optional: any field left empty is simply not shown.</p>
        <div className="a-grid">
          <Field label="Bedrooms (BHK options)" name="configs" error={err("configs")} hint="Comma separated, e.g. 2, 3. Shown as “2 & 3 BHK”"><input {...bind("configs")} /></Field>
          <Field label="Size: smallest (sq ft)" name="areaMin" error={err("areaMin")}><input {...bind("areaMin")} onChange={(e) => setF((p) => recalc({ ...p, areaMin: e.target.value }))} type="number" min={1} /></Field>
          <Field label="Size: largest (sq ft)" name="areaMax" error={err("areaMax")} hint="Leave empty if there is one size"><input {...bind("areaMax")} type="number" min={1} /></Field>
          <Field label="Number of units" name="units" error={err("units")}><input {...bind("units")} type="number" min={1} /></Field>
          <Field label="Total area (acres)" name="totalArea" error={err("totalArea")} hint="Of the whole project, in acres, to one decimal, e.g. 4.5. “Acres” is added for you.">
            <div className="a-suffix"><input {...bind("totalArea")} type="number" min={0} step={0.1} placeholder="4.5" /><span>Acres</span></div>
          </Field>
          <Field label="Number of towers" name="towers" error={err("towers")}><input {...bind("towers")} type="number" min={1} /></Field>
          <Field label="Structure" name="structure" error={err("structure")} hint="e.g. 2B + G + 14 floors, RCC framed"><input {...bind("structure")} placeholder="2B + G + 14" /></Field>
          <Field label="Price per sq ft (₹)" name="pricePerSqft" error={err("pricePerSqft")} hint="Optional. With this and the smallest size above, the price below and every price in the price list are worked out for you, and they follow whenever you change this. Also shown on the property card.">
            <input {...bind("pricePerSqft")} onChange={(e) => setF((p) => recalc({ ...p, pricePerSqft: e.target.value, priceTouched: false, labelTouched: false, unitRows: p.unitRows.map((r) => ({ ...r, manual: false })) }))} type="number" min={1} placeholder="11350" />
          </Field>
          <Field label="Price (₹)" name="price" error={err("price")} hint="Starting price in full rupees, e.g. 15300000. Worked out as price per sq ft × smallest size, but you can type over it. Used on cards and in the EMI calculator. Empty it to calculate again.">
            <input {...bind("price")} onChange={(e) => setF((p) => recalc({ ...p, price: e.target.value, priceTouched: e.target.value.trim() !== "" }))} type="number" min={1} />
          </Field>
          <Field label="Price shown as" name="priceLabel" error={err("priceLabel")} hint="How the price reads on the site, e.g. ₹1.53 Cr. Filled in from the price, but you can type over it. Empty it to fill in again.">
            <input {...bind("priceLabel")} onChange={(e) => setF((p) => recalc({ ...p, priceLabel: e.target.value, labelTouched: e.target.value.trim() !== "" }))} />
          </Field>
          <Field label="Possession" name="possession" error={err("possession")} hint="Also shown as “Status” in About the project"><input {...bind("possession")} placeholder="Ready to move" /></Field>
        </div>
      </section>

      <section className="a-card">
        <h2>4. Worth knowing</h2>
        <p className="sec-where">Shown under the Configuration tiles on the property page, headed "Worth knowing". Use it for disclaimers, terms or a call to action. Leave it empty to hide the section.</p>
        <div className="unit-rows">
          {f.notes.map((t, i) => (
            <div className="unit-rows__row" key={i} style={{ gridTemplateColumns: "1fr auto" }}>
              <div className={`a-field${err(`notes.${i}`) ? " has-error" : ""}`}>
                <textarea aria-label={`Note ${i + 1}`} value={t} maxLength={600} style={{ minHeight: 64 }} placeholder="e.g. All specifications, dimensions, pricing and launch details are indicative and subject to change at the time of official launch." onChange={(e) => setF((p) => ({ ...p, notes: p.notes.map((x, j) => (j === i ? e.target.value : x)) }))} />
                {err(`notes.${i}`) ? <span className="err">{err(`notes.${i}`)}</span> : null}
              </div>
              <button type="button" className="a-btn sm danger" onClick={() => setF((p) => ({ ...p, notes: p.notes.filter((_, j) => j !== i) }))}>Remove</button>
            </div>
          ))}
          {!f.notes.length ? <p className="admin-sub" style={{ margin: "0 0 10px" }}>No notes yet.</p> : null}
          <button type="button" className="a-btn" disabled={f.notes.length >= 20} onClick={() => setF((p) => ({ ...p, notes: [...p.notes, ""] }))}>+ Add a note</button>
          <p className="admin-sub" style={{ margin: "10px 0 0" }}>One note per box, up to 20. Examples: “Limited residences available. Connect now for early access and preferred options.” or “Prices exclude registration and GST.”</p>
        </div>
      </section>

      <section className="a-card">
        <h2>5. About the project</h2>
        <p className="sec-where">The table headed "About the project". Project name, developer, location and status in that table come from the fields above.</p>
        <div className="a-grid">
          <Field label="Connecting road" name="connectingRoad" error={err("connectingRoad")} hint="Also used in the Location section text"><input {...bind("connectingRoad")} /></Field>
          <Field label="RERA number(s)" name="rera" error={err("rera")}><input {...bind("rera")} /></Field>
        </div>
      </section>

      <section className="a-card">
        <h2>6. Price list</h2>
        <p className="sec-where">The table headed "Price list" (and the unit choices in the floor plans). One row per home size.</p>
        <div className="unit-rows price-rows">
          <div className="unit-rows__head" aria-hidden="true">
            <span>Unit type</span><span>Size (sq ft)</span><span>Price (₹)</span><span />
          </div>
          {f.unitRows.map((r, i) => {
            const set = (patch: Partial<UnitRow>) => setF((p) => recalc({ ...p, unitRows: p.unitRows.map((x, j) => (j === i ? { ...x, ...patch } : x)) }));
            const cells: [keyof UnitRow, string, string, (v: string) => void, boolean][] = [
              ["label", "Unit type", "3 BHK Apartment", (v) => set({ label: v }), false],
              ["area", "Size in sq ft", "1850", (v) => set({ area: v }), true],
              // typing a price keeps it; emptying the box lets it follow the price per sq ft again
              ["price", "Price in rupees", "Calculated from the size", (v) => set({ price: v, manual: v.trim() !== "" }), true],
            ];
            return (
              <div className="unit-rows__row" key={i}>
                {cells.map(([c, label, ph, on, numeric]) => {
                  const e = errors[`unitTypes.${i}.${c}`];
                  return (
                    <label key={c} className={`a-field${e ? " has-error" : ""}`}>
                      <span className="unit-rows__label">{label}</span>
                      <input type={numeric ? "number" : "text"} min={numeric ? 1 : undefined} maxLength={numeric ? undefined : 80} value={String(r[c])} placeholder={ph} aria-label={`Row ${i + 1}: ${label}`} onChange={(ev) => on(ev.target.value)} />
                      {e ? <span className="err">{e}</span> : null}
                    </label>
                  );
                })}
                <button type="button" className="a-btn sm danger" onClick={() => setF((p) => ({ ...p, unitRows: p.unitRows.filter((_, j) => j !== i) }))}>Remove</button>
              </div>
            );
          })}
          {!f.unitRows.length ? <p className="admin-sub" style={{ margin: "0 0 10px" }}>No rows yet. Without a price list, the page shows the single price from Configuration.</p> : null}
          <button type="button" className="a-btn" onClick={() => setF((p) => ({ ...p, unitRows: [...p.unitRows, { ...blankUnit }] }))}>+ Add a row</button>
          <p className="admin-sub" style={{ margin: "10px 0 0" }}>One row per home size. Describe the unit type in your own words, e.g. “3 BHK Apartment” or “4 BHK Villa with study”. Set the Price per sq ft in Configuration above and each price here is worked out from its size. You can type over any price; empty the box to calculate it again.</p>
        </div>
      </section>

      <section className="a-card">
        <h2>7. Floor plans</h2>
        <p className="sec-where">The section headed "floor plans". Visitors pick a home size and see its plan. Add one plan for each row of the price list above; it appears when a price list exists.</p>
        {uploading ? <p className="admin-sub" role="status">{uploading}</p> : null}
        {photoErrors.length ? <Alert>{photoErrors.map((m) => <div key={m}>{m}</div>)}</Alert> : null}
        {f.unitRows.length ? (
          <div className="fp-rows">
            {f.unitRows.map((r, i) => (
              <div className="fp-row" key={i}>
                <div className="fp-row__thumb">
                  {r.floorplan ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={r.floorplan} alt="" />
                  ) : (
                    <span>No plan yet</span>
                  )}
                </div>
                <div className="fp-row__body">
                  <strong>{r.label || "Unit type not set"} · {r.area ? `${r.area} sq ft` : "size not set"}</strong>
                  <input aria-label={`Floor plan link for row ${i + 1}`} placeholder="Paste a link or path, or upload a file" value={r.floorplan} onChange={(ev) => setF((p) => ({ ...p, unitRows: p.unitRows.map((x, j) => (j === i ? { ...x, floorplan: ev.target.value } : x)) }))} />
                  <div style={{ display: "flex", gap: 8 }}>
                    <label className="a-btn sm" style={{ cursor: "pointer" }}>
                      {r.floorplan ? "Replace plan" : "Upload plan"}
                      <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => uploadUnitPlan(e, i)} />
                    </label>
                    {r.floorplan ? <button type="button" className="a-btn sm danger" onClick={() => setF((p) => ({ ...p, unitRows: p.unitRows.map((x, j) => (j === i ? { ...x, floorplan: "" } : x)) }))}>Remove plan</button> : null}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="admin-sub">Add rows to the price list above first, then each home size gets a slot for its floor plan here.</p>
        )}
        <div className="a-grid" style={{ marginTop: 12 }}>
          <Field label="Default floor plan (optional)" name="floorplan" error={err("floorplan")} hint="Used for any home size above that has no plan of its own. Upload, or paste a link / path">
            <input {...bind("floorplan")} />
          </Field>
          <Field label=" " name="fpup">
            <label className="a-btn" style={{ cursor: "pointer", justifySelf: "start" }}>
              Upload floor plan
              <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => upload(e, "floorplan")} />
            </label>
          </Field>
        </div>
        <div className="a-grid" style={{ marginTop: 12 }}>
          <Field label="Master plan (optional)" name="masterPlan" error={err("masterPlan")} hint="The site / layout plan of the whole project. Shown on the property page only when added. Upload, or paste a link / path">
            <input {...bind("masterPlan")} />
          </Field>
          <Field label=" " name="mpup">
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <label className="a-btn" style={{ cursor: "pointer" }}>
                {f.masterPlan ? "Replace master plan" : "Upload master plan"}
                <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => upload(e, "masterPlan")} />
              </label>
              {f.masterPlan ? <button type="button" className="a-btn danger" onClick={() => set("masterPlan", "")}>Remove</button> : null}
            </div>
          </Field>
        </div>
        {f.masterPlan ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={f.masterPlan} alt="Master plan preview" style={{ marginTop: 10, maxWidth: 320, borderRadius: 8, border: "1px solid var(--line, #ddd)" }} />
        ) : null}
      </section>

      <section className="a-card">
        <h2>8. Amenities</h2>
        <p className="sec-where">The icon grid headed "Amenities". Icon names must exist on the site (e.g. waves, dumbbell, train).</p>
        <div className="unit-rows amen-rows">
          <div className="unit-rows__head" aria-hidden="true"><span>Icon</span><span>Amenity</span><span /></div>
          {f.amenityRows.map((r, i) => {
            const ei = errors[`amenities.${i}.icon`], el = errors[`amenities.${i}.label`];
            return (
              <div className="unit-rows__row" key={i}>
                <div className={`a-field${ei ? " has-error" : ""}`}>
                  <IconSelect label={`Row ${i + 1}: icon`} value={r.icon} invalid={!!ei} onChange={(v) => setF((p) => ({ ...p, amenityRows: p.amenityRows.map((x, j) => (j === i ? { ...x, icon: v } : x)) }))} />
                  {ei ? <span className="err">{ei}</span> : null}
                </div>
                <div className={`a-field${el ? " has-error" : ""}`}>
                  <input value={r.label} maxLength={80} placeholder="e.g. Swimming pool" aria-label={`Row ${i + 1}: amenity name`} onChange={(ev) => setF((p) => ({ ...p, amenityRows: p.amenityRows.map((x, j) => (j === i ? { ...x, label: ev.target.value } : x)) }))} />
                  {el ? <span className="err">{el}</span> : null}
                </div>
                <button type="button" className="a-btn sm danger" onClick={() => setF((p) => ({ ...p, amenityRows: p.amenityRows.filter((_, j) => j !== i) }))}>Remove</button>
              </div>
            );
          })}
          {!f.amenityRows.length ? <p className="admin-sub" style={{ margin: "0 0 10px" }}>No amenities yet.</p> : null}
          <button type="button" className="a-btn" onClick={() => setF((p) => ({ ...p, amenityRows: [...p.amenityRows, { icon: "", label: "" }] }))}>+ Add an amenity</button>
        </div>
      </section>

      <section className="a-card">
        <h2>9. Location and connectivity</h2>
        <p className="sec-where">The map and the "Nearest places" list. The map is built from the project name, locality and city.</p>
        <div className="a-grid">
          <Field label="Project location (Google Maps link)" name="mapUrl" error={err("mapUrl")} wide hint="Open the project in Google Maps, press Share, then Copy link, and paste it here. The map on the property page will point to this exact spot.">
            <input {...bind("mapUrl")} placeholder="https://maps.app.goo.gl/..." />
          </Field>
          <Field label="Locality guide (button under the map)" name="localitySlug" error={err("localitySlug")} hint="Adds a link to that locality's guide page">
            <Select label="Locality guide" search="Search localities" value={f.localitySlug} onChange={(v) => set("localitySlug", v)} options={[["", "None"], ...(localities.data?.items.map((l) => [l.slug, l.name] as [string, string]) ?? [])]} />
          </Field>
        </div>

        <h3 style={{ margin: "18px 0 8px", fontSize: "0.95rem" }}>Map pin (for &ldquo;Explore Properties Near Me&rdquo;)</h3>
        <p className="sec-where">Optional. Without this, the listing simply doesn&rsquo;t appear on the home page&rsquo;s map. Resolve it from the Google Maps link above, or click the mini-map to drop the pin yourself.</p>
        <div className="a-grid">
          <Field label="Latitude" name="latitude" error={err("latitude")}>
            <input {...bind("latitude")} type="number" step="any" min={-90} max={90} placeholder="12.97160" />
          </Field>
          <Field label="Longitude" name="longitude" error={err("longitude")}>
            <input {...bind("longitude")} type="number" step="any" min={-180} max={180} placeholder="77.59460" />
          </Field>
          <Field label=" " name="resolveCoords">
            <button type="button" className="a-btn" disabled={resolving} onClick={resolveCoordinates} style={{ justifySelf: "start" }}>
              {resolving ? "Resolving…" : "Resolve coordinates from the map link"}
            </button>
          </Field>
        </div>
        {resolveMsg.error ? <Alert>{resolveMsg.error}</Alert> : null}
        {resolveMsg.ok ? <Alert kind="ok">{resolveMsg.ok}</Alert> : null}
        <LocationPicker
          lat={num(f.latitude)}
          lng={num(f.longitude)}
          onPick={(lat, lng) => setF((p) => ({ ...p, latitude: String(lat.toFixed(6)), longitude: String(lng.toFixed(6)) }))}
        />

        <h3 style={{ margin: "18px 0 8px", fontSize: "0.95rem" }}>Nearest places</h3>
        <div className="unit-rows place-rows">
          <div className="unit-rows__head" aria-hidden="true"><span>Icon</span><span>Place</span><span>Travel time</span><span /></div>
          {f.placeRows.map((r, i) => {
            const set1 = (patch: Partial<PlaceRow>) => setF((p) => ({ ...p, placeRows: p.placeRows.map((x, j) => (j === i ? { ...x, ...patch } : x)) }));
            const ei = errors[`connectivity.${i}.icon`], ep = errors[`connectivity.${i}.place`], et = errors[`connectivity.${i}.time`];
            return (
              <div className="unit-rows__row" key={i}>
                <div className={`a-field${ei ? " has-error" : ""}`}>
                  <IconSelect label={`Row ${i + 1}: icon`} value={r.icon} invalid={!!ei} onChange={(v) => set1({ icon: v })} />
                  {ei ? <span className="err">{ei}</span> : null}
                </div>
                <div className={`a-field${ep ? " has-error" : ""}`}>
                  <input value={r.place} maxLength={100} placeholder="e.g. Namma Metro (Purple Line)" aria-label={`Row ${i + 1}: place`} onChange={(ev) => set1({ place: ev.target.value })} />
                  {ep ? <span className="err">{ep}</span> : null}
                </div>
                <div className={`a-field${et ? " has-error" : ""}`}>
                  <input value={r.time} maxLength={40} placeholder="e.g. 6 min" aria-label={`Row ${i + 1}: travel time`} onChange={(ev) => set1({ time: ev.target.value })} />
                  {et ? <span className="err">{et}</span> : null}
                </div>
                <button type="button" className="a-btn sm danger" onClick={() => setF((p) => ({ ...p, placeRows: p.placeRows.filter((_, j) => j !== i) }))}>Remove</button>
              </div>
            );
          })}
          {!f.placeRows.length ? <p className="admin-sub" style={{ margin: "0 0 10px" }}>No places yet.</p> : null}
          <button type="button" className="a-btn" onClick={() => setF((p) => ({ ...p, placeRows: [...p.placeRows, { icon: "", place: "", time: "" }] }))}>+ Add a place</button>
        </div>
      </section>

      <section className="a-card">
        <h2>10. Enquiry panel (right side of the page)</h2>
        <p className="sec-where">The advisor card next to the enquiry form. The EMI calculator uses the price from Configuration.</p>
        <div className="a-grid">
          <Field label="Advisor *" name="advisorKey" error={err("advisorKey")}>
            <Select label="Advisor" value={f.advisorKey} onChange={(v) => set("advisorKey", v)} options={[["", "Choose an advisor"], ...(advisors.data?.items.map((a) => [a.key, a.name] as [string, string]) ?? [])]} />
          </Field>
        </div>
      </section>

      <section className="a-card">
        <h2>11. Home page and sorting</h2>
        <p className="sec-where">Not part of the property page itself. Controls where this listing appears on the home page.</p>
        <div className="a-grid" style={{ gridTemplateColumns: "1fr", marginBottom: 12 }}>
          <label style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
            <input type="checkbox" checked={f.hotSelling} onChange={(e) => set("hotSelling", e.target.checked)} />
            <span><b>Show in “Hot selling properties”</b><br /><span className="hint">The home page row near the top. If no listing is ticked, the 6 newest are shown instead.</span></span>
          </label>
          <label style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
            <input type="checkbox" checked={f.handpicked} onChange={(e) => set("handpicked", e.target.checked)} />
            <span><b>Show in “Handpicked by our advisors”</b><br /><span className="hint">The home page row further down. If no listing is ticked, all Bengaluru listings are shown instead.</span></span>
          </label>
        </div>
        <div className="a-grid">
          <Field label="Posted on" name="postedAt" error={err("postedAt")} hint="Used for “Newest” sorting. Defaults to today"><input {...bind("postedAt")} type="date" /></Field>
        </div>
      </section>

      <div className="a-sticky">
        <button type="button" className="a-btn primary" disabled={busy} onClick={(e) => submit(e, "PUBLISHED")}>
          {busy ? "Saving…" : f.status === "PUBLISHED" ? "Save & keep live" : "Publish"}
        </button>
        <button type="button" className="a-btn" disabled={busy} onClick={(e) => submit(e, "DRAFT")}>
          {f.status === "PUBLISHED" ? "Unpublish (save as draft)" : "Save draft"}
        </button>
        <span className="admin-sub" style={{ margin: 0 }}>
          Status: {f.status === "PUBLISHED" ? "Live" : "Draft"}
        </span>
        <span className="admin-sub" style={{ margin: 0 }} role="status" aria-live="polite">
          {auto.kind === "saving" ? "Saving draft…" : null}
          {auto.kind === "saved" ? `Draft saved automatically at ${auto.at.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}${auto.problems ? `. ${auto.problems} field${auto.problems === 1 ? "" : "s"} need attention (marked in red).` : ""}` : null}
          {auto.kind === "local" || auto.kind === "error" ? auto.msg : null}
        </span>
      </div>
    </form>
  );
}
