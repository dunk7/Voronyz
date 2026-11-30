"use client";

import { useEffect, useRef } from "react";

/** Actual V3 slide mesh — soft footbed over firm base, exploding. */
const LAYERS_MP4 = "/graphics/v3-slides-layers-v6.mp4";
const LAYERS_POSTER = "/graphics/v3-slides-layers-v6-poster.png";

/**
 * Real V3 double-density slide (v3_44t soft over v3_38b firm).
 * Layers split apart and reassemble — no spin.
 */
export default function ProductSpin() {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;

    const tryPlay = () => {
      el.muted = true;
      void el.play().catch(() => {});
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) tryPlay();
        else el.pause();
      },
      { threshold: 0.2 },
    );
    observer.observe(el);
    tryPlay();

    return () => observer.disconnect();
  }, []);

  return (
    <video
      ref={videoRef}
      src={LAYERS_MP4}
      className="block h-auto w-full bg-black"
      style={{ aspectRatio: "1 / 1" }}
      poster={LAYERS_POSTER}
      muted
      loop
      playsInline
      autoPlay
      preload="auto"
      aria-label="Voronyz V3 slide double-density cushion layers splitting apart and closing"
    />
  );
}
