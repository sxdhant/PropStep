import type { Listing } from "@/lib/types";

/** The slim shape "Explore Properties Near Me" needs — built server-side so the client bundle only gets what it uses. */
export type DiscoverableListing = {
  slug: string;
  title: string;
  project?: string;
  developer?: string;
  locality: string;
  city: string;
  type: string;
  price_label: string;
  image?: { id: string; alt: string };
  posted: string;
  lat: number;
  lng: number;
};

/** Keeps only listings with a resolved map pin (lib/data.ts already filters this; this is the shape conversion). */
export function toDiscoverable(l: Listing & { latitude: number; longitude: number }): DiscoverableListing {
  return {
    slug: l.slug,
    title: l.title,
    project: l.project,
    developer: l.developer,
    locality: l.locality,
    city: l.city,
    type: l.type,
    price_label: l.price_label,
    image: l.images[0],
    posted: l.posted,
    lat: l.latitude,
    lng: l.longitude,
  };
}
