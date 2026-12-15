"use client";

/**
 * In this Next.js version, `dynamic(..., { ssr: false })` is only allowed inside a Client Component — using it
 * directly in a Server Component now errors (see node_modules/next/dist/docs/01-app/02-guides/lazy-loading.md).
 * app/page.tsx is a Server Component, so this tiny client wrapper holds the dynamic import instead; the page
 * just renders <DiscoverySection /> like any other component.
 */
import dynamic from "next/dynamic";
import type { DiscoverableListing } from "./types";

const PropertyDiscovery = dynamic(() => import("./PropertyDiscovery"), {
  ssr: false,
  loading: () => <div className="pd pd--loading" aria-hidden="true" />,
});

export default function DiscoverySection({ listings }: { listings: DiscoverableListing[] }) {
  return <PropertyDiscovery listings={listings} />;
}
