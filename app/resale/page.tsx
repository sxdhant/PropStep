import type { Metadata } from "next";
import Link from "next/link";
import Icon from "@/components/Icon";
import ClampText from "@/components/ClampText";
import ResaleBrowser from "@/components/ResaleBrowser";
import { Crumbs, Split } from "@/components/primitives";
import { getResaleListings } from "@/lib/data";

export const metadata: Metadata = {
  title: "Resale properties in Bengaluru",
  description: "Resale homes, commercial spaces and plots in Bengaluru, each legally checked and visited by a Propstep advisor.",
  alternates: { canonical: "/resale/" },
};

export default async function ResalePage() {
  const listings = await getResaleListings();

  return (
    <>
      <section className="page-hero" style={{ paddingTop: "calc(var(--header-h) + 8px)" }}>
        <div className="container">
          <Crumbs items={[["Home", "/"], ["Resale", "/resale/"]]} />
          <div className="page-hero__grid" style={{ rowGap: 6 }}>
            <div style={{ gridColumn: "1 / -1" }}>
              <p className="eyebrow" style={{ marginTop: 20 }} data-reveal="">
                Resale · Propstep Advisory
              </p>
              <h1 className="h1" data-split="" style={{ fontSize: "clamp(0.62rem, 2.6vw, 1.95rem)", maxWidth: "none", whiteSpace: "nowrap" }}>
                <Split>
                  Resale homes, commercial spaces &amp; plots in <em>Bengaluru</em>.
                </Split>
              </h1>
            </div>
            <div style={{ gridColumn: "1 / -1" }}>
              <ClampText className="lead" style={{ fontSize: "clamp(0.85rem, 1.1vw, 1rem)" }}>
                Resale homes, commercial spaces and plots from across the market — each one legally checked and visited by an advisor before it’s listed. Looking for something specific? Our advisors see new stock before it goes online.
              </ClampText>
            </div>
          </div>
        </div>
      </section>

      <ResaleBrowser listings={listings} />

      <section className="section" style={{ paddingBlock: "clamp(32px,4vw,52px)" }}>
        <div className="container">
          <p className="eyebrow">Selling your property?</p>
          <div className="btn-row" style={{ marginTop: 16 }}>
            <Link className="btn btn--sm" href="/contact-us/?type=sell">
              Get a free valuation <Icon name="arrow-right" className="icon--arrow" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
