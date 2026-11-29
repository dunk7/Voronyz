"use client";

import { useEffect, useRef } from "react";

/** Slide silhouette + soft/firm sole split — no outer lattice. */
const LAYERS_MP4 = "/graphics/v3-slides-layers-v5.mp4";
const LAYERS_POSTER = "/graphics/v3-slides-layers-v5-poster.png";

/**
 * Recognizable slide: footprint sole + midfoot strap.
 * Soft footbed over firm base splits apart and reassembles —
 * no spin, no outer Voronyz lattice shell, no jagged tread.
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
      aria-label="Voronyz slide with soft over firm cushion layers splitting apart and closing"
    />
  );
}
