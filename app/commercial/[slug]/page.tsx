import type { Metadata } from "next";
import ListingDetail, { listingMetadata } from "@/components/ListingDetail";
import { getCommercialListings } from "@/lib/data";

export const revalidate = 3600; // admin edits also revalidate by tag
export const generateStaticParams = async () => (await getCommercialListings()).map((l) => ({ slug: l.slug }));

type Params = { params: Promise<{ slug: string }> };

export const generateMetadata = async ({ params }: Params): Promise<Metadata> => listingMetadata((await params).slug, "commercial");

export default async function CommercialListingPage({ params }: Params) {
  return <ListingDetail slug={(await params).slug} section="commercial" />;
}
