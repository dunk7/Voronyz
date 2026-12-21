"use client";

import { useCallback, useRef, useState } from "react";
import Link from "next/link";
import {
  SHOWROOM_FOOTWEAR,
  showroomFootwearHref,
  showroomHeroForColor,
  type ShowroomFootwearItem,
} from "@/lib/showroom";

function ShelfVisual({
  item,
  lit,
}: {
  item: ShowroomFootwearItem;
  lit?: boolean;
}) {
  const hero = showroomHeroForColor(item, "black");

  return (
    <>
      <span
        className={`showroom-spot ${lit ? "showroom-spot--on" : ""}`}
        aria-hidden
      />
      <div className="showroom-product">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={hero}
          alt={item.alt}
          className="showroom-product__img"
          draggable={false}
        />
        <span className="showroom-contact-shadow" aria-hidden />
      </div>
      <div className="showroom-label showroom-label--always">
        <span className="showroom-label__name">{item.name}</span>
      </div>
    </>
  );
}

type Props = {
  active: boolean;
};

/**
 * Clean horizontal footwear rail — soft contact shadows, hover/active
 * spotlight, click straight to the real PDP. No glass bars, bubbles, or
 * inline focus modal.
 */
export default function FootwearShowroom({ active }: Props) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [carouselIndex, setCarouselIndex] = useState(0);
  const trackRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    scrollLeft: number;
    moved: boolean;
  } | null>(null);

  const onCarouselScroll = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    const slides = Array.from(el.children) as HTMLElement[];
    if (slides.length === 0) return;
    const mid = el.scrollLeft + el.clientWidth / 2;
    let best = 0;
    let bestDist = Number.POSITIVE_INFINITY;
    slides.forEach((slide, i) => {
      const center = slide.offsetLeft + slide.offsetWidth / 2;
      const dist = Math.abs(center - mid);
      if (dist < bestDist) {
        bestDist = dist;
        best = i;
      }
    });
    setCarouselIndex(best);
  }, []);

  function onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    const el = trackRef.current;
    if (!el) return;
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      scrollLeft: el.scrollLeft,
      moved: false,
    };
  }

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    const el = trackRef.current;
    if (!drag || drag.pointerId !== e.pointerId || !el) return;
    const dx = e.clientX - drag.startX;
    if (Math.abs(dx) > 6) drag.moved = true;
    if (!drag.moved) return;
    el.scrollLeft = drag.scrollLeft - dx;
  }

  function endPointer(e: React.PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    dragRef.current = null;
  }

  function hrefFor(item: ShowroomFootwearItem) {
    return showroomFootwearHref(item);
  }

  if (!active) return null;

  return (
    <div className="showroom-carousel showroom-carousel--rail">
      <div
        ref={trackRef}
        className="showroom-carousel__track"
        onScroll={onCarouselScroll}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endPointer}
        onPointerCancel={endPointer}
        role="list"
        aria-label="Footwear showroom"
      >
        {SHOWROOM_FOOTWEAR.map((item, index) => {
          const lit =
            hoveredId === item.id ||
            (hoveredId === null && carouselIndex === index);
          return (
            <Link
              key={item.id}
              href={hrefFor(item)}
              role="listitem"
              data-product={item.id}
              className={`showroom-carousel__slide showroom-shelf ${
                lit ? "showroom-shelf--lit" : ""
              }`}
              onMouseEnter={() => setHoveredId(item.id)}
              onMouseLeave={() => setHoveredId(null)}
              onFocus={() => setHoveredId(item.id)}
              onBlur={() => setHoveredId(null)}
              onClick={(e) => {
                // Suppress navigation if the user was drag-scrolling the rail.
                if (dragRef.current?.moved) {
                  e.preventDefault();
                }
              }}
              aria-label={`Shop ${item.name}`}
            >
              <ShelfVisual item={item} lit={lit} />
            </Link>
          );
        })}
      </div>
    </div>
  );
}
