"use client";

import FootwearShowroom from "./FootwearShowroom";
import ApparelRack from "./ApparelRack";
import { showroomHasApparel } from "@/lib/showroom";
import "./showroom.css";

type Props = {
  /** When false, omit the page-level H1 (homepage already has an SEO H1). */
  includeSeoHeading?: boolean;
  /** Restrict to one section — used by dedicated routes. Default: both stacked. */
  sections?: "both" | "footwear" | "apparel";
};

/**
 * Flagship interactive Showroom — dark concrete footwear shelves and
 * brushed-metal apparel rack as naturally stacked sections (no mode toggle).
 */
export default function ShowroomExperience({
  includeSeoHeading = true,
  sections = "both",
}: Props) {
  const hasApparel = showroomHasApparel();
  const showFootwear = sections === "both" || sections === "footwear";
  const showApparel =
    hasApparel && (sections === "both" || sections === "apparel");

  return (
    <div className="showroom-stack" id="showroom">
      {includeSeoHeading ? (
        <h1 className="showroom-sr-only">3D-printed footwear showroom</h1>
      ) : null}

      {showFootwear ? (
        <section
          className="showroom-root showroom-root--footwear"
          aria-label="Interactive footwear showroom"
        >
          <div className="showroom-stage showroom-stage--footwear" data-mode="footwear">
            <p className="showroom-section-kicker">Interactive Footwear Showroom</p>
            <FootwearShowroom active />
          </div>
        </section>
      ) : null}

      {showApparel ? (
        <section
          className="showroom-root showroom-root--apparel"
          aria-label="Interactive apparel rack"
          id="apparel-rack"
        >
          <div className="showroom-stage showroom-stage--apparel" data-mode="apparel">
            <p className="showroom-section-kicker showroom-section-kicker--light">
              Interactive Apparel Rack
            </p>
            <ApparelRack active />
          </div>
        </section>
      ) : null}
    </div>
  );
}
