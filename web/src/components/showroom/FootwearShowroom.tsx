"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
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

/** Three copies → seamless infinite loop (jump stays in the middle set). */
const LOOP_COPIES = 3;

function ShelfVisual({
  item,
  color,
  onColorChange,
}: {
  item: ShowroomFootwearItem;
  color: string;
  onColorChange: (next: string) => void;
}) {
  const hero = showroomHeroForColor(item, color);
  const switchable = item.colors.length > 1;
  const isWhite = color.trim().toLowerCase() === "white";

  return (
    <>
      <Link
        href={showroomFootwearHref(item, color)}
        className="showroom-shelf__hit"
        aria-label={`Shop ${item.name}${color ? ` in ${footwearColorLabel(color)}` : ""}`}
        onClick={(e) => {
          if (
            (e.currentTarget.closest(".showroom-carousel__track") as HTMLElement | null)
              ?.dataset.dragging === "1"
          ) {
            e.preventDefault();
          }
        }}
      >
        <div
          className={`showroom-product${isWhite ? " showroom-product--white" : ""}`}
        >
          {isWhite ? (
            <span className="showroom-white-pedestal" aria-hidden />
          ) : null}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={hero}
            alt={item.alt}
            className={`showroom-product__img${
              item.mirrorX ? " showroom-product__img--mirror" : ""
            }${isWhite ? " showroom-product__img--white" : ""}`}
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
          className="showroom-inline-swatches showroom-inline-swatches--visible"
          role="group"
          aria-label={`${item.name} colorways`}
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
 * Shared footwear showcase rail — used on the homepage (and legacy /showroom redirect).
 * Infinite horizontal loop; only the centered middle-copy slide is lit/active.
 * Mobile: native scroll-snap. Desktop: mouse-drag assist + chevrons.
 */
export default function FootwearShowroom({ active }: Props) {
  const [carouselIndex, setCarouselIndex] = useState(0);
  const [colorsById, setColorsById] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      SHOWROOM_FOOTWEAR.map((item) => [item.id, item.colors[0] ?? "black"])
    )
  );
  const trackRef = useRef<HTMLDivElement>(null);
  const loopingRef = useRef(false);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    scrollLeft: number;
    moved: boolean;
  } | null>(null);

  const items = SHOWROOM_FOOTWEAR;
  const total = items.length;

  const loopSlides = useMemo(
    () =>
      Array.from({ length: LOOP_COPIES }, (_, copy) =>
        items.map((item) => ({
          item,
          copy,
          key: `${copy}-${item.id}`,
        }))
      ).flat(),
    [items]
  );

  const scrollSlideIntoView = useCallback(
    (slideIndex: number, behavior: ScrollBehavior) => {
      const el = trackRef.current;
      if (!el) return;
      const slides = Array.from(el.children) as HTMLElement[];
      const target = slides[slideIndex];
      if (!target) return;
      const elRect = el.getBoundingClientRect();
      const targetRect = target.getBoundingClientRect();
      const delta =
        targetRect.left +
        targetRect.width / 2 -
        (elRect.left + elRect.width / 2);
      el.scrollTo({ left: el.scrollLeft + delta, behavior });
    },
    []
  );

  const syncFromScroll = useCallback(() => {
    const el = trackRef.current;
    if (!el || loopingRef.current || total === 0) return;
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

    const logical = ((best % total) + total) % total;
    setCarouselIndex(logical);

    // Keep the viewport inside the middle copy so looping never hits a hard edge.
    if (best < total || best >= total * 2) {
      const targetIndex = total + logical;
      const target = slides[targetIndex];
      if (!target) return;
      loopingRef.current = true;
      const delta =
        target.offsetLeft +
        target.offsetWidth / 2 -
        mid;
      el.scrollLeft += delta;
      requestAnimationFrame(() => {
        loopingRef.current = false;
      });
    }
  }, [total]);

  const scrollToLogical = useCallback(
    (logicalIndex: number, behavior: ScrollBehavior = "smooth") => {
      const clamped = ((logicalIndex % total) + total) % total;
      // Prefer the middle copy so we never animate across a loop jump.
      scrollSlideIntoView(total + clamped, behavior);
      setCarouselIndex(clamped);
    },
    [scrollSlideIntoView, total]
  );

  const scrollByDir = useCallback(
    (dir: -1 | 1) => {
      scrollToLogical(carouselIndex + dir, "smooth");
    },
    [carouselIndex, scrollToLogical]
  );

  // Land on the middle copy of the first model when the section activates.
  useEffect(() => {
    if (!active || total === 0) return;
    const id = window.requestAnimationFrame(() => {
      scrollSlideIntoView(total, "auto");
      setCarouselIndex(0);
      syncFromScroll();
    });
    return () => window.cancelAnimationFrame(id);
  }, [active, scrollSlideIntoView, syncFromScroll, total]);

  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        scrollByDir(-1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        scrollByDir(1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, scrollByDir]);

  /** Mouse-only drag. Touch uses native pan-x + mandatory snap. */
  function onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    const target = e.target as HTMLElement | null;
    if (
      target?.closest(
        ".showroom-carousel__nav, .showroom-inline-swatch, .showroom-carousel__dot"
      )
    ) {
      return;
    }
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
    if (e.pointerType !== "mouse") return;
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
    const wasDragging = drag.moved;
    dragRef.current = null;
    window.setTimeout(() => {
      if (el) el.dataset.dragging = "0";
    }, 0);
    if (wasDragging) syncFromScroll();
  }

  function setColor(item: ShowroomFootwearItem, next: string) {
    setColorsById((prev) => ({ ...prev, [item.id]: next }));
  }

  if (!active) return null;

  return (
    <div className="showroom-carousel showroom-carousel--rail">
      <button
        type="button"
        className="showroom-carousel__nav showroom-carousel__nav--prev"
        aria-label="Previous footwear"
        onClick={() => scrollByDir(-1)}
      >
        ‹
      </button>
      <button
        type="button"
        className="showroom-carousel__nav showroom-carousel__nav--next"
        aria-label="Next footwear"
        onClick={() => scrollByDir(1)}
      >
        ›
      </button>

      <div
        ref={trackRef}
        className="showroom-carousel__track"
        onScroll={syncFromScroll}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endPointer}
        onPointerCancel={endPointer}
        role="list"
        aria-label="Footwear collection"
      >
        {loopSlides.map(({ item, key, copy }, slideIndex) => {
          const color = colorsById[item.id] ?? item.colors[0] ?? "black";
          const logical = slideIndex % total;
          // Only the middle loop copy is "active" so off-screen clones don't
          // steal focus, swatch clicks, or duplicate aria-pressed state.
          const isActive = logical === carouselIndex && copy === 1;
          return (
            <div
              key={key}
              role="listitem"
              data-product={item.id}
              data-copy={Math.floor(slideIndex / total)}
              className={`showroom-carousel__slide showroom-shelf${
                isActive ? " showroom-shelf--active showroom-shelf--lit" : ""
              }`}
            >
              <ShelfVisual
                item={item}
                color={color}
                onColorChange={(next) => setColor(item, next)}
              />
            </div>
          );
        })}
      </div>

      <div className="showroom-carousel__chrome" aria-live="polite">
        <div
          className="showroom-carousel__dots"
          role="tablist"
          aria-label="Footwear models"
        >
          {items.map((item, index) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={carouselIndex === index}
              aria-label={`${item.name} (${index + 1} of ${total})`}
              className={`showroom-carousel__dot${
                carouselIndex === index ? " showroom-carousel__dot--active" : ""
              }`}
              onClick={() => scrollToLogical(index)}
            />
          ))}
        </div>
        <p className="showroom-carousel__counter">
          {carouselIndex + 1} / {total}
        </p>
      </div>
    </div>
  );
}
