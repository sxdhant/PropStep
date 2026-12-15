/**
 * Server-only. Turns a Google Maps link (long-form, or a shortened maps.app.goo.gl / goo.gl link) into the
 * coordinates it points to. Never guesses from address text — when a link carries no coordinates, this returns
 * a "not found" result instead of inventing one.
 *
 * This must never be imported into a client component: it calls `fetch` with a strict hostname allowlist to
 * follow short-link redirects, and that policy decision belongs on the server.
 */

export type Coordinates = { lat: number; lng: number };
export type ResolveResult = ({ ok: true } & Coordinates) | { ok: false; reason: "unsupported" | "not_found" | "fetch_failed"; message: string };

/** Hosts this resolver will ever fetch or accept a final redirect target from. */
const ALLOWED_HOSTS = new Set(["maps.app.goo.gl", "goo.gl", "www.google.com", "maps.google.com", "google.com"]);
const SHORT_HOSTS = new Set(["maps.app.goo.gl", "goo.gl"]);
const MAX_HOPS = 5;

/** `@lat,lng,zoom`, `?q=lat,lng`, `/place/.../@lat,lng`, or the embed-style `!3dlat!4dlng`. */
function extractCoordinates(url: URL): Coordinates | null {
  const text = decodeURIComponent(url.toString());
  const bang = text.match(/!3d(-?\d{1,3}(?:\.\d+)?)!4d(-?\d{1,3}(?:\.\d+)?)/);
  const at = text.match(/@(-?\d{1,3}(?:\.\d+)?),(-?\d{1,3}(?:\.\d+)?)(?:,|$|[^0-9.-])/);
  let pair = bang ?? at;
  if (!pair) {
    const q = url.searchParams.get("q") ?? url.searchParams.get("query");
    const m = q?.match(/^(-?\d{1,3}(?:\.\d+)?),\s*(-?\d{1,3}(?:\.\d+)?)$/);
    if (m) pair = m;
  }
  if (!pair) return null;
  const lat = Number(pair[1]);
  const lng = Number(pair[2]);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return { lat, lng };
}

/** Follows redirects by hand, hop by hop, refusing to leave the allowlist at any step. */
async function followRedirects(start: URL): Promise<URL | null> {
  let current = start;
  for (let hop = 0; hop < MAX_HOPS; hop++) {
    if (!ALLOWED_HOSTS.has(current.hostname)) return null;
    let res: Response;
    try {
      res = await fetch(current, {
        redirect: "manual",
        signal: AbortSignal.timeout(5000),
        headers: { "User-Agent": "Mozilla/5.0 (compatible; PropstepBot/1.0)" },
      });
    } catch {
      return null;
    }
    const isRedirect = res.status >= 300 && res.status < 400;
    const location = isRedirect ? res.headers.get("location") : null;
    if (!isRedirect || !location) return current; // final response (redirect or not) — use what we have
    try {
      current = new URL(location, current);
    } catch {
      return null;
    }
  }
  return ALLOWED_HOSTS.has(current.hostname) ? current : null;
}

const UNSUPPORTED: ResolveResult = { ok: false, reason: "unsupported", message: "That doesn't look like a Google Maps link. Paste one starting with https://maps.app.goo.gl or https://www.google.com/maps." };
const NOT_FOUND: ResolveResult = { ok: false, reason: "not_found", message: "Could not read coordinates from that link. Open it in Google Maps, make sure it points at the exact spot, then copy the link again." };
const FETCH_FAILED: ResolveResult = { ok: false, reason: "fetch_failed", message: "Could not open that short link just now. Try again, or paste the long address from the browser's address bar instead." };

/** Resolves a Google Maps URL to coordinates. Never run automatically — call this only on-demand (admin action). */
export async function resolveCoordinates(input: string): Promise<ResolveResult> {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    return UNSUPPORTED;
  }
  if (url.protocol !== "https:" || !ALLOWED_HOSTS.has(url.hostname)) return UNSUPPORTED;

  let final = url;
  if (SHORT_HOSTS.has(url.hostname)) {
    const resolved = await followRedirects(url);
    if (!resolved) return FETCH_FAILED;
    final = resolved;
  }
  const coords = extractCoordinates(final);
  return coords ? { ok: true, ...coords } : NOT_FOUND;
}
