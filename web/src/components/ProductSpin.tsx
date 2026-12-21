"use client";

import { useEffect, useRef, useState } from "react";

/** Making-of Reel — print supports to finished V3 slide (1:1). */
const REEL_MP4 = "/graphics/voronyz-making-of-reel.mp4";
const REEL_POSTER = "/graphics/voronyz-making-of-reel-poster.jpg";

/**
 * Making-of Reel loop for All Footwear: supports → finished slide spin.
 * Autoplay starts muted; a subtle control unmutes the track.
 * Container stays clean white — no brand label chrome above the video.
 */
export default function ProductSpin() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(true);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;

    const tryPlay = () => {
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

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    el.muted = muted;
  }, [muted]);

  const toggleMute = () => {
    const el = videoRef.current;
    const next = !muted;
    setMuted(next);
    if (el) {
      el.muted = next;
      if (!next) void el.play().catch(() => {});
    }
  };

  return (
    <div className="product-reel relative">
      {/* Crop the burned-in brand wordmark that sits in the top of the reel frames. */}
      <div className="product-reel-frame">
        <video
          ref={videoRef}
          src={REEL_MP4}
          className="product-reel-video block h-full w-full object-cover object-bottom"
          poster={REEL_POSTER}
          muted={muted}
          loop
          playsInline
          autoPlay
          preload="auto"
          aria-label="Making-of reel: Recovery Air Slides from print supports to finished product"
        />
      </div>
      <button
        type="button"
        className="product-reel-mute"
        onClick={toggleMute}
        aria-label={muted ? "Unmute reel" : "Mute reel"}
        aria-pressed={!muted}
      >
        {muted ? (
          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden>
            <path
              fill="currentColor"
              d="M4.5 9.5v5h3.2L12 18.8V5.2L7.7 9.5H4.5zm11.2 1.1 1.4-1.4 1.1 1.1-1.4 1.4 1.4 1.4-1.1 1.1-1.4-1.4-1.4 1.4-1.1-1.1 1.4-1.4-1.4-1.4 1.1-1.1 1.4 1.4z"
            />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden>
            <path
              fill="currentColor"
              d="M4.5 9.5v5h3.2L12 18.8V5.2L7.7 9.5H4.5zm9.3 1.2a3.2 3.2 0 0 1 0 2.6l-1.1-.6a1.9 1.9 0 0 0 0-1.4l1.1-.6zm1.9-2.1a6 6 0 0 1 0 6.8l-1.1-.7a4.6 4.6 0 0 0 0-5.4l1.1-.7z"
            />
          </svg>
        )}
      </button>
    </div>
  );
}
