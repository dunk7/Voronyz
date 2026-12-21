import type { ReactNode } from "react";

type FootGlowSectionProps = {
  className?: string;
  /** Smaller print — homepage placement above the catalog. */
  poster?: boolean;
  /** Foot x-ray artwork (print reel removed — All Footwear uses the studio printer still). */
  variant?: "xray";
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

function GlowPoster({
  children,
  compact = false,
  line = POSTER_LINE,
}: {
  children: ReactNode;
  compact?: boolean;
  line?: string;
}) {
  return (
    <figure
      className={`glow-poster ${compact ? "glow-poster-compact" : "glow-poster-run"}`}
    >
      <div className="glow-poster-sheet">
        {children}
        {/* eslint-disable-next-line @next/next/no-img-element -- paper grain overlay */}
        <img src={PAPER_SRC} alt="" aria-hidden className="glow-poster-paper" />
      </div>
      <figcaption className="glow-poster-copy">{line}</figcaption>
    </figure>
  );
}

/**
 * Full-bleed foot x-ray pause (legacy artwork helper).
 * All Footwear no longer uses a making-of reel — see AllFootwearStudioRender.
 */
export default function FootGlowSection({
  className = "",
  poster = false,
  hero = false,
  caption,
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

  return (
    <section
      aria-label="Foot inside a shoe"
      className={`foot-glow-section relative ml-[calc(50%-50vw)] w-screen max-w-[100vw] bg-black py-6 sm:py-10 ${className}`}
    >
      <div className="mx-auto w-full max-w-6xl">{xray}</div>
    </section>
  );
}
