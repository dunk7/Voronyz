"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
import CarouselChevron from "@/components/icons/CarouselChevron";

/** Three copies → seamless infinite loop (teleport stays in the middle set). */
const LOOP_COPIES = 3;

function ShelfVisual({
  item,
  color,
  onColorChange,
  priority,
}: {
  item: ShowroomFootwearItem;
  color: string;
  onColorChange: (next: string) => void;
  /** High priority for the middle loop copy; all copies still load eagerly. */
  priority?: boolean;
}) {
  const hero = showroomHeroForColor(item, color);
  const switchable = item.colors.length > 1;
  const isWhite = color.trim().toLowerCase() === "white";

  return (
    <>
      <Link
        href={showroomFootwearHref(item, color)}
        prefetch={true}
        className="showroom-shelf__hit cursor-pointer"
        aria-label={`Shop ${item.name}${color ? ` in ${footwearColorLabel(color)}` : ""}`}
        onClick={(e) => {
          // Only block navigation when the rail was actually dragged.
          // Never wait on animations, settle timers, or router.push.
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
            /* Every model (incl. Dragonflies + Sport Clogs) must paint — never lazy-blank. */
            loading="eager"
            decoding="async"
            fetchPriority={priority ? "high" : "auto"}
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
  const router = useRouter();
  const [carouselIndex, setCarouselIndex] = useState(0);
  const [colorsById, setColorsById] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      SHOWROOM_FOOTWEAR.map((item) => [item.id, item.colors[0] ?? "black"])
    )
  );
  const trackRef = useRef<HTMLDivElement>(null);
  const loopingRef = useRef(false);
  const scrollRafRef = useRef<number | null>(null);
  const settleTimerRef = useRef<number | null>(null);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    scrollLeft: number;
    moved: boolean;
  } | null>(null);

  const items = SHOWROOM_FOOTWEAR;
  const total = items.length;

  // Warm-prefetch every footwear PDP so clicks navigate instantly.
  useEffect(() => {
    if (!active) return;
    for (const item of items) {
      const color = item.colors[0] ?? "black";
      try {
        router.prefetch(showroomFootwearHref(item, color));
      } catch {
        // ignore
      }
    }
  }, [active, items, router]);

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

  /** Instant teleport into the middle copy — snap off to avoid flicker. */
  const teleportToMiddle = useCallback(
    (logical: number) => {
      const el = trackRef.current;
      if (!el || total === 0) return;
      const slides = Array.from(el.children) as HTMLElement[];
      const targetIndex = total + (((logical % total) + total) % total);
      const target = slides[targetIndex];
      if (!target) return;

      loopingRef.current = true;
      const prevSnap = el.style.scrollSnapType;
      el.style.scrollSnapType = "none";
      const mid = el.scrollLeft + el.clientWidth / 2;
      const delta =
        target.offsetLeft + target.offsetWidth / 2 - mid;
      el.scrollLeft += delta;
      // Force layout, then restore snap on the next frame.
      void el.offsetWidth;
      requestAnimationFrame(() => {
        el.style.scrollSnapType = prevSnap;
        requestAnimationFrame(() => {
          loopingRef.current = false;
        });
      });
    },
    [total]
  );

  const closestSlideIndex = useCallback(() => {
    const el = trackRef.current;
    if (!el) return total; // middle copy of first
    const slides = Array.from(el.children) as HTMLElement[];
    if (slides.length === 0) return total;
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
    return best;
  }, [total]);

  const syncFromScroll = useCallback(() => {
    const el = trackRef.current;
    if (!el || loopingRef.current || total === 0) return;

    // rAF-coalesce index updates — never setState on every wheel/touch tick.
    if (scrollRafRef.current == null) {
      scrollRafRef.current = window.requestAnimationFrame(() => {
        scrollRafRef.current = null;
        if (loopingRef.current) return;
        const best = closestSlideIndex();
        const logical = ((best % total) + total) % total;
        setCarouselIndex((prev) => (prev === logical ? prev : logical));
      });
    }

    // Single settle timer for loop teleports (reset while scrolling).
    if (settleTimerRef.current) window.clearTimeout(settleTimerRef.current);
    settleTimerRef.current = window.setTimeout(() => {
      settleTimerRef.current = null;
      if (loopingRef.current) return;
      const settled = closestSlideIndex();
      const settledLogical = ((settled % total) + total) % total;
      setCarouselIndex((prev) =>
        prev === settledLogical ? prev : settledLogical
      );
      if (settled < total || settled >= total * 2) {
        teleportToMiddle(settledLogical);
      }
    }, 140);
  }, [closestSlideIndex, teleportToMiddle, total]);

  const scrollToLogical = useCallback(
    (logicalIndex: number, behavior: ScrollBehavior = "smooth") => {
      const clamped = ((logicalIndex % total) + total) % total;
      // Prefer the middle copy so we never animate across a loop jump.
      scrollSlideIntoView(total + clamped, behavior);
      setCarouselIndex(clamped);
    },
    [scrollSlideIntoView, total]
  );

  /**
   * Directional nav — always step to the adjacent physical slide so wrapping
   * 5→1 and 1→5 animates forward/back into the neighboring copy, then teleports.
   */
  const scrollByDir = useCallback(
    (dir: -1 | 1) => {
      if (total === 0) return;
      const current = closestSlideIndex();
      const next = current + dir;
      const max = total * LOOP_COPIES - 1;
      if (next < 0 || next > max) return;
      scrollSlideIntoView(next, "smooth");
      setCarouselIndex(((next % total) + total) % total);
    },
    [closestSlideIndex, scrollSlideIntoView, total]
  );

  // Land on the middle copy of the first model before first paint when possible.
  useEffect(() => {
    if (!active || total === 0) return;
    let cancelled = false;
    const run = () => {
      if (cancelled) return;
      teleportToMiddle(0);
      setCarouselIndex(0);
    };
    // Sync teleport as soon as layout exists — avoid a lazy-blank first paint
    // stuck on copy 0 while Dragonflies / Sport Clogs sit off-screen.
    run();
    const id = window.requestAnimationFrame(run);
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(id);
    };
  }, [active, teleportToMiddle, total]);

  // Warm-decode all 5 black heroes (and keep them hot) so every model paints
  // through the infinite loop — including Dragonflies + Sport Clogs.
  useEffect(() => {
    if (!active) return;
    const hrefs = items.map((item) => showroomHeroForColor(item, "black"));
    const imgs = hrefs.map((href) => {
      const img = new window.Image();
      img.decoding = "async";
      img.loading = "eager";
      img.src = href;
      return img;
    });
    return () => {
      imgs.forEach((img) => {
        img.src = "";
      });
    };
  }, [active, items]);

  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (document.documentElement.dataset.apparelRackActive === "1") return;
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

  useEffect(() => {
    return () => {
      if (scrollRafRef.current != null) {
        window.cancelAnimationFrame(scrollRafRef.current);
      }
      if (settleTimerRef.current != null) {
        window.clearTimeout(settleTimerRef.current);
      }
    };
  }, []);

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

  const carouselRef = useRef<HTMLDivElement>(null);
  const prevNavRef = useRef<HTMLButtonElement>(null);

  // Keep arrow vertical centers locked to .showroom-label__name (±2px).
  useEffect(() => {
    if (!active) return;
    const root = carouselRef.current;
    if (!root) return;

    const syncNavBottom = () => {
      const label = root.querySelector(
        ".showroom-shelf--active .showroom-label__name",
      ) as HTMLElement | null;
      const nav = prevNavRef.current;
      if (!label || !nav) return;
      const rootRect = root.getBoundingClientRect();
      const labelRect = label.getBoundingClientRect();
      const labelCenterFromBottom =
        rootRect.bottom - (labelRect.top + labelRect.height / 2);
      const navHalf = nav.getBoundingClientRect().height / 2;
      const bottom = Math.max(0, labelCenterFromBottom - navHalf);
      root.style.setProperty("--showroom-nav-bottom", `${bottom}px`);
    };

    syncNavBottom();
    const ro = new ResizeObserver(syncNavBottom);
    ro.observe(root);
    window.addEventListener("resize", syncNavBottom);
    const id = window.requestAnimationFrame(syncNavBottom);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", syncNavBottom);
      window.cancelAnimationFrame(id);
    };
  }, [active, carouselIndex, items.length]);

  if (!active) return null;

  return (
    <div
      className="showroom-carousel showroom-carousel--rail"
      ref={carouselRef}
    >
      <button
        type="button"
        ref={prevNavRef}
        className="showroom-carousel__nav showroom-carousel__nav--prev"
        aria-label="Previous footwear"
        onMouseDown={(e) => e.preventDefault()}
        onClick={(e) => {
          scrollByDir(-1);
          (e.currentTarget as HTMLButtonElement).blur();
        }}
      >
        <CarouselChevron direction="prev" />
      </button>
      <button
        type="button"
        className="showroom-carousel__nav showroom-carousel__nav--next"
        aria-label="Next footwear"
        onMouseDown={(e) => e.preventDefault()}
        onClick={(e) => {
          scrollByDir(1);
          (e.currentTarget as HTMLButtonElement).blur();
        }}
      >
        <CarouselChevron direction="next" />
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
                /* Middle copy gets high fetch priority; all copies stay eager. */
                priority={copy === 1}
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
