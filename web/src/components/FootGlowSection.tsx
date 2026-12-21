import type { ReactNode } from "react";
import ProductSpin from "@/components/ProductSpin";

type FootGlowSectionProps = {
  className?: string;
  /** Smaller print — homepage placement above the catalog. */
  poster?: boolean;
  /**
   * Homepage keeps the foot x-ray. All Footwear uses the making-of Reel loop.
   */
  variant?: "xray" | "print";
  /** Homepage hero. Dominant foot glow on the full-bleed paper stage. */
  hero?: boolean;
  /** Sits under the poster, left-aligned, so it never covers the artwork. */
  caption?: ReactNode;
};

/** Original artwork, served as uploaded. The glow is opacity only. */
const XRAY_SRC = "/graphics/foot-xray.png";
const HATCH_SRC = "/graphics/foot-hatch.png";
/** Hero assets: near-black punched to alpha so paper shows through (no blend trap). */
const XRAY_HERO_SRC = "/graphics/foot-xray-glow.png";
const HATCH_HERO_SRC = "/graphics/foot-hatch-glow.png";
const PAPER_SRC = "/graphics/crinkled-poster.jpg";
const POSTER_LINE = "Shaped around your foot.";
const SPIN_LINE = "Making of the Recovery Air Slides.";

function GlowPoster({
  children,
  compact = false,
  line = POSTER_LINE,
  paper = true,
  /** Hide the caption under the sheet (print reel has no brand label chrome). */
  hideCaption = false,
}: {
  children: ReactNode;
  compact?: boolean;
  line?: string;
  /** Crinkled overlay — skip for the making-of Reel stage. */
  paper?: boolean;
  hideCaption?: boolean;
}) {
  return (
    <figure
      className={`glow-poster ${compact ? "glow-poster-compact" : "glow-poster-run"}`}
    >
      <div className={`glow-poster-sheet ${paper ? "" : "glow-poster-sheet-spin"}`}>
        {children}
        {paper ? (
          // eslint-disable-next-line @next/next/no-img-element -- paper grain overlay
          <img src={PAPER_SRC} alt="" aria-hidden className="glow-poster-paper" />
        ) : null}
      </div>
      {hideCaption ? null : (
        <figcaption className="glow-poster-copy">{line}</figcaption>
      )}
    </figure>
  );
}

/**
 * Full-bleed pause between Footwear and Apparel.
 * The line drawing sits over the x-ray as a soft screen overlay and slowly breathes.
 * All Footwear uses the making-of Reel (supports → finished slide spin).
 */
export default function FootGlowSection({
  className = "",
  poster = false,
  hero = false,
  caption,
  variant = "xray",
}: FootGlowSectionProps) {
  const xraySrc = hero ? XRAY_HERO_SRC : XRAY_SRC;
  const hatchSrc = hero ? HATCH_HERO_SRC : HATCH_SRC;

  const xray = (
        <div
          className={`foot-glow-frame relative aspect-[2000/1399] w-full ${
            hero ? "foot-glow-hero-frame" : "bg-black"
          } ${poster ? "foot-glow-poster-frame" : ""}`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- keep the uploaded PNG bytes, no optimizer */}
          <img
            src={xraySrc}
            alt="X-ray of a foot inside a shoe"
            width={1500}
            height={1049}
            draggable={false}
            className="foot-glow-layer"
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={hatchSrc}
            alt=""
            aria-hidden
            width={2000}
            height={1399}
            draggable={false}
            className="foot-glow-layer foot-glow-hatch"
          />
        </div>
  );

  if (hero) {
    return (
      <div aria-hidden className={`hero-foot-glow ${className}`}>
        {xray}
      </div>
    );
  }

  if (poster) {
    return (
      <section
        aria-label="Foot inside a shoe"
        className={`foot-glow-section foot-glow-poster relative pt-2 pb-10 sm:pt-4 sm:pb-14 ${className}`}
      >
        <div className="mx-auto flex w-full max-w-6xl justify-center px-6">
          <div className="w-full max-w-[17rem] sm:max-w-xs md:max-w-sm">
            <GlowPoster compact>{xray}</GlowPoster>
            {caption ? <div className="mt-4 text-left">{caption}</div> : null}
          </div>
        </div>
      </section>
    );
  }

  if (variant === "print") {
    return (
      <section
        aria-label="Making of the Recovery Air Slides reel"
        className={`foot-glow-section foot-glow-section--reel relative py-10 sm:py-14 ${className}`}
      >
        {/* White studio stage, no brand wordmark / label above the reel. */}
        <GlowPoster paper={false} line={SPIN_LINE} hideCaption>
          <ProductSpin />
        </GlowPoster>
      </section>
    );
  }

  return (
    <section
      aria-label="Foot inside a shoe"
      className={`foot-glow-section relative ml-[calc(50%-50vw)] w-screen max-w-[100vw] bg-black py-6 sm:py-10 ${className}`}
    >
      <div className="mx-auto w-full max-w-6xl">{xray}</div>
    </section>
  );
}
