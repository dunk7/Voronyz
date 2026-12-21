"use client";

import { useCallback, useRef, useState } from "react";
import Link from "next/link";
import {
  SHOWROOM_FOOTWEAR,
  showroomFootwearHref,
  showroomHeroForColor,
  type ShowroomFootwearItem,
} from "@/lib/showroom";
import {
  footwearColorLabel,
  footwearColorSwatch,
} from "@/lib/footwearColors";

function ShelfVisual({
  item,
  color,
  lit,
  onColorChange,
}: {
  item: ShowroomFootwearItem;
  color: string;
  lit?: boolean;
  onColorChange: (next: string) => void;
}) {
  const hero = showroomHeroForColor(item, color);
  const switchable = item.colors.length > 1;

  return (
    <>
      <span
        className={`showroom-spot ${lit ? "showroom-spot--on" : ""}`}
        aria-hidden
      />
      <Link
        href={showroomFootwearHref(item, color)}
        className="showroom-shelf__hit"
        aria-label={`Shop ${item.name}${color ? ` in ${footwearColorLabel(color)}` : ""}`}
        onClick={(e) => {
          // Suppress navigation if the user was drag-scrolling the rail.
          if (
            (e.currentTarget.closest(".showroom-carousel__track") as HTMLElement | null)
              ?.dataset.dragging === "1"
          ) {
            e.preventDefault();
          }
        }}
      >
        <div className="showroom-product">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={hero}
            alt={item.alt}
            className={`showroom-product__img${
              item.mirrorX ? " showroom-product__img--mirror" : ""
            }`}
            draggable={false}
          />
          <span className="showroom-contact-shadow" aria-hidden />
        </div>
        <div className="showroom-label showroom-label--always">
          <span className="showroom-label__name">{item.name}</span>
        </div>
      </Link>

      {switchable ? (
        <div
          className={`showroom-inline-swatches ${
            lit ? "showroom-inline-swatches--visible" : ""
          }`}
          role="group"
          aria-label={`${item.name} colorways`}
          aria-hidden={!lit}
        >
          {item.colors.map((c) => {
            const selected = c === color;
            return (
              <button
                key={c}
                type="button"
                className={`showroom-inline-swatch${
                  selected ? " showroom-inline-swatch--active" : ""
                }`}
                aria-label={footwearColorLabel(c)}
                aria-pressed={selected}
                tabIndex={lit ? 0 : -1}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onColorChange(c);
                }}
                onPointerDown={(e) => e.stopPropagation()}
              >
                <span
                  className="showroom-inline-swatch__dot"
                  style={{ backgroundColor: footwearColorSwatch(c) }}
                  aria-hidden
                />
              </button>
            );
          })}
        </div>
      ) : null}
    </>
  );
}

type Props = {
  active: boolean;
};

/**
 * Zellerfeld-style footwear rail — generous architectural slots, scroll-snap
 * through ~2–2.5 shoes on desktop / 1 + peeks on mobile, overhead studio
 * spotlight on the center/hovered shoe, and inline colorway dots.
 */
export default function FootwearShowroom({ active }: Props) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [carouselIndex, setCarouselIndex] = useState(0);
  const [colorsById, setColorsById] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      SHOWROOM_FOOTWEAR.map((item) => [item.id, item.colors[0] ?? "black"])
    )
  );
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
    el.dataset.dragging = "0";
  }

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    const el = trackRef.current;
    if (!drag || drag.pointerId !== e.pointerId || !el) return;
    const dx = e.clientX - drag.startX;
    if (Math.abs(dx) > 6) {
      drag.moved = true;
      el.dataset.dragging = "1";
    }
    if (!drag.moved) return;
    el.scrollLeft = drag.scrollLeft - dx;
  }

  function endPointer(e: React.PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    const el = trackRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    dragRef.current = null;
    // Keep the dragging flag briefly so the click handler can read it.
    window.setTimeout(() => {
      if (el) el.dataset.dragging = "0";
    }, 0);
  }

  function setColor(item: ShowroomFootwearItem, next: string) {
    setColorsById((prev) => ({ ...prev, [item.id]: next }));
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
          const color = colorsById[item.id] ?? item.colors[0] ?? "black";
          return (
            <div
              key={item.id}
              role="listitem"
              data-product={item.id}
              className={`showroom-carousel__slide showroom-shelf ${
                lit ? "showroom-shelf--lit" : ""
              }`}
              onMouseEnter={() => setHoveredId(item.id)}
              onMouseLeave={() => setHoveredId(null)}
              onFocusCapture={() => setHoveredId(item.id)}
              onBlurCapture={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                  setHoveredId(null);
                }
              }}
            >
              <ShelfVisual
                item={item}
                color={color}
                lit={lit}
                onColorChange={(next) => setColor(item, next)}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
