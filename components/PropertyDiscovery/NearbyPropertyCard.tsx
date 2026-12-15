"use client";

import Link from "next/link";
import { photoUrl } from "@/lib/img";
import { formatDistance } from "@/lib/maps/distance";
import type { DiscoverableListing } from "./types";

type Props = { listing: DiscoverableListing; distanceKm?: number; selected: boolean; onSelect: () => void };

export default function NearbyPropertyCard({ listing, distanceKm, selected, onSelect }: Props) {
  return (
    <article className={`pd-card${selected ? " pd-card--selected" : ""}`}>
      <button type="button" className="pd-card__main" onClick={onSelect} aria-pressed={selected}>
        {listing.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="pd-card__img" src={photoUrl(listing.image.id, 240, [3, 2], 65)} alt={listing.image.alt} loading="lazy" />
        ) : (
          <span className="pd-card__img pd-card__img--none" aria-hidden="true" />
        )}
        <span className="pd-card__body">
          <span className="pd-card__title">{listing.project ?? listing.title}</span>
          <span className="pd-card__loc">{listing.locality}</span>
          <span className="pd-card__facts">
            <span className="pd-card__price">{listing.price_label}</span>
            <span className="pd-card__type">{listing.type}</span>
          </span>
          {typeof distanceKm === "number" ? <span className="pd-card__distance">{formatDistance(distanceKm)}</span> : null}
        </span>
      </button>
      <Link className="pd-card__link" href={`/properties/${listing.slug}/`}>
        View details
      </Link>
    </article>
  );
}
