"use client";

import { useCallback, useRef, useState } from "react";
import SoftImage from "@/components/ui/SoftImage";

export const EXTRUDER_GALLERY_FRAMES = [
  {
    src: "/images/extruder-real.jpg",
    alt: "Voronyz in-house stainless-steel TPU pellet-to-filament extruder — pure white studio",
  },
  {
    src: "/images/exploded-toolhead.jpg",
    alt: "Voronyz extruder toolhead exploded view — stainless drive, sensors, and nozzle",
  },
] as const;

type Props = {
  /** Optional heading override for reuse under All Footwear / Engineering. */
  headingId?: string;
  className?: string;
};

/**
 * Filament Extruder gallery — white studio framing, square ≤2px controls,
 * click + swipe between views. Zero broken images; CLS-safe aspect box.
 */
export default function ExtruderGallery({
  headingId = "extruder-gallery-heading",
  className = "",
}: Props) {
  const [index, setIndex] = useState(0);
  const trackRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    moved: boolean;
  } | null>(null);

  const total = EXTRUDER_GALLERY_FRAMES.length;
  const frame = EXTRUDER_GALLERY_FRAMES[index] ?? EXTRUDER_GALLERY_FRAMES[0];

  const go = useCallback(
    (next: number) => {
      const clamped = ((next % total) + total) % total;
      setIndex(clamped);
    },
    [total],
  );

  function onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (e.button !== 0) return;
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      moved: false,
    };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  }

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    if (Math.abs(e.clientX - drag.startX) > 8) drag.moved = true;
  }

  function onPointerUp(e: React.PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    dragRef.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    if (!drag.moved) return;
    const dx = e.clientX - drag.startX;
    if (dx <= -40) go(index + 1);
    else if (dx >= 40) go(index - 1);
  }

  return (
    <div className={`extruder-gallery ${className}`.trim()}>
      <div
        ref={trackRef}
        className="extruder-gallery__stage"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => {
          dragRef.current = null;
        }}
        role="region"
        aria-roledescription="carousel"
        aria-labelledby={headingId}
      >
        <div className="extruder-gallery__frame">
          <SoftImage
            key={frame.src}
            src={frame.src}
            alt={frame.alt}
            fill
            className="object-contain object-center"
            sizes="(max-width: 768px) 100vw, 48rem"
            priority={index === 0}
            showLogoPlaceholder={false}
          />
        </div>

        <button
          type="button"
          className="extruder-gallery__nav extruder-gallery__nav--prev"
          aria-label="Previous extruder view"
          onClick={() => go(index - 1)}
        >
          ‹
        </button>
        <button
          type="button"
          className="extruder-gallery__nav extruder-gallery__nav--next"
          aria-label="Next extruder view"
          onClick={() => go(index + 1)}
        >
          ›
        </button>
      </div>

      <div
        className="extruder-gallery__thumbs"
        role="tablist"
        aria-label="Extruder views"
      >
        {EXTRUDER_GALLERY_FRAMES.map((item, i) => (
          <button
            key={item.src}
            type="button"
            role="tab"
            aria-selected={i === index}
            aria-label={`View ${i + 1} of ${total}`}
            className={`extruder-gallery__thumb${
              i === index ? " is-active" : ""
            }`}
            onClick={() => go(i)}
          >
            <span className="extruder-gallery__thumb-media">
              <SoftImage
                src={item.src}
                alt=""
                fill
                className="object-contain object-center"
                sizes="4.5rem"
                showLogoPlaceholder={false}
              />
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
