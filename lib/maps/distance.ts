/** Straight-line (great-circle) distance helpers. The "approximate, as the crow flies" caveat is UI copy, not here. */

export type LatLng = { lat: number; lng: number };

const EARTH_RADIUS_KM = 6371;
const toRad = (deg: number) => (deg * Math.PI) / 180;

/** Haversine distance between two points, in kilometres. */
export function haversineKm(a: LatLng, b: LatLng): number {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h = sinLat * sinLat + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** "850 m away" under 1 km, else "2.4 km away" to one decimal. */
export function formatDistance(km: number): string {
  if (km < 1) return `${Math.max(0, Math.round(km * 1000))} m away`;
  return `${km.toFixed(1)} km away`;
}
