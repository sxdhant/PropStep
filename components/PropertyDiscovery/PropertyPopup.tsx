import { formatDistance } from "@/lib/maps/distance";
import type { DiscoverableListing } from "./types";

type Props = { listing: DiscoverableListing; distanceKm?: number };

/**
 * The floating preview that opens on marker click. Rendered into a maplibre-gl Popup via `react-dom/client`'s
 * `createRoot` (see InteractiveMap.tsx) — that root sits outside the app's own React tree, so this deliberately
 * uses a plain `<a>` rather than `next/link`, which needs the app router's context to work.
 * All listing text is interpolated as normal JSX (never dangerouslySetInnerHTML), so nothing from the database
 * can inject markup here. Deliberately text-only (no image/card chrome) — just enough to place the pin and
 * decide whether to tap through.
 */
export default function PropertyPopup({ listing, distanceKm }: Props) {
  return (
    <a className="pd-popup" href={`/properties/${listing.slug}/`}>
      {listing.developer ? <p className="pd-popup__dev">{listing.developer}</p> : null}
      <p className="pd-popup__title">{listing.project ?? listing.title}</p>
      <p className="pd-popup__loc">{listing.locality}</p>
      <div className="pd-popup__facts">
        <span className="pd-popup__price">{listing.price_label}</span>
        {typeof distanceKm === "number" ? <span className="pd-popup__distance">{formatDistance(distanceKm)}</span> : null}
      </div>
    </a>
  );
}
