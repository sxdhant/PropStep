import type { Metadata } from "next";
import ListingDetail, { listingMetadata } from "@/components/ListingDetail";
import { getListings } from "@/lib/data";

export const revalidate = 3600; // admin edits also revalidate by tag
// Existing listings are prerendered; ones added in the admin panel render on first visit (dynamicParams stays on)
export const generateStaticParams = async () => (await getListings()).map((l) => ({ slug: l.slug }));

type Params = { params: Promise<{ slug: string }> };

export const generateMetadata = async ({ params }: Params): Promise<Metadata> => listingMetadata((await params).slug);

export default async function ListingPage({ params }: Params) {
  return <ListingDetail slug={(await params).slug} />;
}
