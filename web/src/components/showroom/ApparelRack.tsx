"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  SHOWROOM_APPAREL_RAIL,
  showroomApparelHref,
  showroomApparelRailById,
} from "@/lib/showroom";
import { footwearColorLabel } from "@/lib/footwearColors";
import CarouselChevron from "@/components/icons/CarouselChevron";

type Props = {
  active: boolean;
};

/** Three copies → seamless infinite loop (teleport stays in the middle set). */
const LOOP_COPIES = 3;

/**
 * Focus scale only — no rotateY. Flat tee silhouettes exaggerated the old
 * profile rotateY and looked like a weird spin; hoodies hid it in bulk.
 * Both garment types stay face-forward and steady.
 *
 * Pronounced idle→focus range so shirts and hoodies clearly grow as they
 * land in center. Side cards stay visibly smaller (~0.76); the centered
 * card smoothly scales up to ~1.12. Driven via rAF + direct DOM transforms
 * (not React state) so scroll stays smooth.
 */
const FOCUS_SCALE = 1.12;
const IDLE_SCALE = 0.76;
const HOVER_BOOST = 1.06;
/** Distance (in slot widths) at which a card reaches full idle scale. */
const SCALE_FALLOFF_SLOTS = 0.92;
const IDLE_OPACITY = 0.78;
const FOCUS_OPACITY = 1;

/** iOS momentum can pause scroll events briefly — wait longer before re-anchoring. */
const SETTLE_MS = 320;

function easeOutCubic(t: number) {
  const x = Math.min(1, Math.max(0, t));
  return 1 - (1 - x) ** 3;
}

function scaleFromDistance(distSlots: number) {
  const t = easeOutCubic(1 - Math.min(1, Math.max(0, distSlots) / SCALE_FALLOFF_SLOTS));
  return IDLE_SCALE + (FOCUS_SCALE - IDLE_SCALE) * t;
}

function opacityFromDistance(distSlots: number) {
  const t = easeOutCubic(1 - Math.min(1, Math.max(0, distSlots) / SCALE_FALLOFF_SLOTS));
  return IDLE_OPACITY + (FOCUS_OPACITY - IDLE_OPACITY) * t;
}

/**
 * Apparel horizontal browse — clean white-studio garments, no hangers,
 * no rail hooks, no price tags on the rack. Infinite wrap like footwear.
 * Vertical page scroll is never trapped.
 */
export default function ApparelRack({ active }: Props) {
  const router = useRouter();
  const stageRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const visualRefs = useRef<Map<string, HTMLElement>>(new Map());
  const loopingRef = useRef(false);
  const touchingRef = useRef(false);
  const scrollRafRef = useRef<number | null>(null);
  const settleTimerRef = useRef<number | null>(null);
  const slidesCacheRef = useRef<HTMLElement[] | null>(null);
  const progressFillRef = useRef<HTMLSpanElement>(null);
  const lastProgressRef = useRef(-1);
  const hoverIdRef = useRef<string | null>(null);
  const lastActiveKeyRef = useRef<string | null>(null);
  const reducedMotionRef = useRef(false);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startScroll: number;
    moved: boolean;
  } | null>(null);

  const [hoverId, setHoverId] = useState<string | null>(null);
  /** Live index for caption / progress — safe to update while scrolling. */
  const [focusId, setFocusId] = useState<string>(
    SHOWROOM_APPAREL_RAIL[0]?.id ?? "",
  );
  /**
   * Settled index drives active class (z-index / contact shadow) after
   * momentum ends. Continuous focus scale is applied via rAF + DOM so we
   * never thrash React transforms mid-swipe (snap + teleport + CSS
   * transition was the primary iOS Safari glitch source).
   */
  const [settledId, setSettledId] = useState<string>(
    SHOWROOM_APPAREL_RAIL[0]?.id ?? "",
  );

  const pieces = SHOWROOM_APPAREL_RAIL;
  const total = pieces.length;

  const loopSlides = useMemo(
    () =>
      Array.from({ length: LOOP_COPIES }, (_, copy) =>
        pieces.map((piece) => ({
          piece,
          copy,
          key: `${copy}-${piece.id}`,
        })),
      ).flat(),
    [pieces],
  );

  const focused = useMemo(
    () => showroomApparelRailById(hoverId ?? focusId) ?? pieces[0] ?? null,
    [hoverId, focusId, pieces],
  );
  const visualId = hoverId ?? settledId;
  const activeIndex = Math.max(0, pieces.findIndex((p) => p.id === visualId));

  // Warm-prefetch every apparel PDP so clicks navigate instantly.
  useEffect(() => {
    if (!active) return;
    const hrefs = new Set(
      pieces.map((piece) => showroomApparelHref(piece)),
    );
    hrefs.add("/apparel");
    hrefs.forEach((href) => {
      try {
        router.prefetch(href);
      } catch {
        // ignore
      }
    });
  }, [active, pieces, router]);

  useEffect(() => {
    hoverIdRef.current = hoverId;
  }, [hoverId]);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      reducedMotionRef.current = mq.matches;
    };
    sync();
    mq.addEventListener?.("change", sync);
    return () => mq.removeEventListener?.("change", sync);
  }, []);

  const setItemRef = useCallback((key: string, node: HTMLDivElement | null) => {
    slidesCacheRef.current = null;
    if (node) itemRefs.current.set(key, node);
    else itemRefs.current.delete(key);
  }, []);

  const setVisualRef = useCallback((key: string, node: HTMLElement | null) => {
    if (node) {
      visualRefs.current.set(key, node);
      // Seed once via DOM — never put transform/opacity in React `style`
      // or re-renders (caption/settle) will stomp continuous rAF scales.
      if (!node.dataset.scaleReady) {
        node.style.transform = `translate3d(0, 0, 0) scale(${IDLE_SCALE})`;
        node.style.opacity = String(IDLE_OPACITY);
        node.style.transition = "none";
        node.dataset.scaleReady = "1";
      }
    } else {
      visualRefs.current.delete(key);
    }
  }, []);

  const getSlides = useCallback(() => {
    if (slidesCacheRef.current) return slidesCacheRef.current;
    const el = scrollRef.current;
    if (!el) return [];
    const slides = Array.from(
      el.querySelectorAll<HTMLElement>("[data-apparel-slide]"),
    );
    slidesCacheRef.current = slides;
    return slides;
  }, []);

  /**
   * Continuous GPU scale/opacity from distance-to-center.
   * Direct DOM writes only — no React re-render per scroll pixel.
   * Distances use getBoundingClientRect (not offsetLeft) so track padding
   * cannot shift the focus peak away from the visual viewport center.
   */
  const applyFocusScales = useCallback(() => {
    const el = scrollRef.current;
    if (!el || total === 0) return;
    const slides = getSlides();
    if (slides.length === 0) return;

    const elRect = el.getBoundingClientRect();
    const mid = elRect.left + elRect.width / 2;
    const hover = hoverIdRef.current;
    const reduced = reducedMotionRef.current;
    let bestKey: string | null = null;
    let bestDist = Number.POSITIVE_INFINITY;

    slides.forEach((slide) => {
      const key = slide.dataset.slideKey;
      if (!key) return;
      const visual = visualRefs.current.get(key);
      if (!visual) return;

      const slideRect = slide.getBoundingClientRect();
      const center = slideRect.left + slideRect.width / 2;
      const distPx = Math.abs(center - mid);
      const slotW = Math.max(1, slideRect.width);
      const distSlots = distPx / slotW;
      const copy = Number(slide.dataset.copy ?? "0");
      const pieceId = slide.dataset.pieceId ?? "";

      let scale = reduced
        ? distSlots < 0.45
          ? FOCUS_SCALE
          : IDLE_SCALE
        : scaleFromDistance(distSlots);
      let opacity = reduced
        ? distSlots < 0.45
          ? FOCUS_OPACITY
          : IDLE_OPACITY
        : opacityFromDistance(distSlots);

      // Desktop hover gently lifts a middle-copy piece without fighting scroll focus.
      if (hover && copy === 1 && pieceId === hover && distSlots < 1.15) {
        scale = Math.max(scale, Math.min(FOCUS_SCALE, HOVER_BOOST));
        opacity = FOCUS_OPACITY;
      }

      visual.style.transform = `translate3d(0, 0, 0) scale(${scale})`;
      visual.style.opacity = String(opacity);
      // No CSS transition while scrolling — continuous rAF interpolation is smoother
      // and avoids snap/teleport fighting a 0.45s ease mid-momentum.
      visual.style.transition = "none";

      if (distPx < bestDist) {
        bestDist = distPx;
        bestKey = key;
      }
    });

    if (bestKey !== lastActiveKeyRef.current) {
      if (lastActiveKeyRef.current) {
        const prev = itemRefs.current.get(lastActiveKeyRef.current);
        prev?.classList.remove("handrail-piece--focus");
      }
      if (bestKey) {
        const next = itemRefs.current.get(bestKey);
        next?.classList.add("handrail-piece--focus");
      }
      lastActiveKeyRef.current = bestKey;
    }
  }, [getSlides, total]);

  const scrollSlideIntoView = useCallback(
    (slideIndex: number, behavior: ScrollBehavior) => {
      const el = scrollRef.current;
      if (!el) return;
      const slides = getSlides();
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
    [getSlides],
  );

  const teleportToMiddle = useCallback(
    (logical: number) => {
      const el = scrollRef.current;
      if (!el || total === 0) return;
      const slides = getSlides();
      const targetIndex = total + (((logical % total) + total) % total);
      const target = slides[targetIndex];
      if (!target) return;

      loopingRef.current = true;
      const prevSnap = el.style.scrollSnapType;
      el.style.scrollSnapType = "none";
      // Use viewport rects (same as scrollSlideIntoView) so track padding
      // cannot mis-teleport the middle copy.
      const elRect = el.getBoundingClientRect();
      const targetRect = target.getBoundingClientRect();
      const delta =
        targetRect.left +
        targetRect.width / 2 -
        (elRect.left + elRect.width / 2);
      el.scrollLeft += delta;
      void el.offsetWidth;
      // Re-paint scales instantly at the new scrollLeft so wraparound never
      // flashes idle→focus or the wrong middle-copy size.
      applyFocusScales();
      requestAnimationFrame(() => {
        applyFocusScales();
        // Keep snap off one extra frame so iOS momentum cannot fight re-snap.
        requestAnimationFrame(() => {
          el.style.scrollSnapType = prevSnap || "";
          applyFocusScales();
          requestAnimationFrame(() => {
            loopingRef.current = false;
            applyFocusScales();
          });
        });
      });
    },
    [applyFocusScales, getSlides, total],
  );

  const closestSlideIndex = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return total;
    const slides = getSlides();
    if (slides.length === 0) return total;
    const elRect = el.getBoundingClientRect();
    const mid = elRect.left + elRect.width / 2;
    let best = 0;
    let bestDist = Number.POSITIVE_INFINITY;
    slides.forEach((slide, i) => {
      const rect = slide.getBoundingClientRect();
      const center = rect.left + rect.width / 2;
      const dist = Math.abs(center - mid);
      if (dist < bestDist) {
        bestDist = dist;
        best = i;
      }
    });
    return best;
  }, [getSlides, total]);

  const settleLoop = useCallback(() => {
    if (loopingRef.current || touchingRef.current || total === 0) return;
    const settled = closestSlideIndex();
    const settledLogical = ((settled % total) + total) % total;
    const id = pieces[settledLogical]?.id;
    if (id) {
      setFocusId((prev) => (prev === id ? prev : id));
      setSettledId((prev) => (prev === id ? prev : id));
    }
    applyFocusScales();
    if (settled < total || settled >= total * 2) {
      teleportToMiddle(settledLogical);
    }
  }, [applyFocusScales, closestSlideIndex, pieces, teleportToMiddle, total]);

  const syncFromScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el || loopingRef.current || total === 0) return;

    // Drive progress bar via DOM — avoid React re-render every scroll frame.
    const max = el.scrollWidth - el.clientWidth;
    const next = max > 0 ? el.scrollLeft / max : 0;
    if (Math.abs(next - lastProgressRef.current) > 0.004) {
      lastProgressRef.current = next;
      const fill = progressFillRef.current;
      if (fill) {
        fill.style.width = `${Math.max(12, next * 100)}%`;
      }
      const bar = fill?.parentElement;
      if (bar) {
        bar.setAttribute("aria-valuenow", String(Math.round(next * 100)));
      }
    }

    // Continuous focus scale + caption update, coalesced to one rAF.
    if (scrollRafRef.current == null) {
      scrollRafRef.current = window.requestAnimationFrame(() => {
        scrollRafRef.current = null;
        if (loopingRef.current) return;
        applyFocusScales();
        const best = closestSlideIndex();
        const logical = ((best % total) + total) % total;
        const id = pieces[logical]?.id;
        if (id) setFocusId((prev) => (prev === id ? prev : id));
      });
    }

    if (settleTimerRef.current) window.clearTimeout(settleTimerRef.current);
    settleTimerRef.current = window.setTimeout(() => {
      settleTimerRef.current = null;
      settleLoop();
    }, SETTLE_MS);
  }, [applyFocusScales, closestSlideIndex, pieces, settleLoop, total]);

  // Land on the middle copy before first paint.
  useEffect(() => {
    if (!active || total === 0) return;
    let cancelled = false;
    const run = () => {
      if (cancelled) return;
      teleportToMiddle(0);
      const id = pieces[0]?.id ?? "";
      setFocusId(id);
      setSettledId(id);
      applyFocusScales();
    };
    run();
    const id = window.requestAnimationFrame(run);
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(id);
    };
  }, [active, applyFocusScales, pieces, teleportToMiddle, total]);

  // Re-apply scales when hover changes (desktop) without waiting for scroll.
  useEffect(() => {
    if (!active) return;
    applyFocusScales();
  }, [active, applyFocusScales, hoverId, settledId]);

  useEffect(() => {
    if (!active) return;
    const root = scrollRef.current;
    if (!root) return;

    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(syncFromScroll);
    };

    const onTouchStart = () => {
      touchingRef.current = true;
      if (settleTimerRef.current) {
        window.clearTimeout(settleTimerRef.current);
        settleTimerRef.current = null;
      }
    };
    const onTouchEnd = () => {
      touchingRef.current = false;
      if (settleTimerRef.current) window.clearTimeout(settleTimerRef.current);
      settleTimerRef.current = window.setTimeout(() => {
        settleTimerRef.current = null;
        settleLoop();
      }, SETTLE_MS);
    };

    const onScrollEnd = () => {
      if (touchingRef.current || loopingRef.current) return;
      settleLoop();
    };

    syncFromScroll();
    applyFocusScales();
    root.addEventListener("scroll", onScroll, { passive: true });
    root.addEventListener("scrollend", onScrollEnd as EventListener);
    root.addEventListener("touchstart", onTouchStart, { passive: true });
    root.addEventListener("touchend", onTouchEnd, { passive: true });
    root.addEventListener("touchcancel", onTouchEnd, { passive: true });
    window.addEventListener("resize", syncFromScroll);

    return () => {
      cancelAnimationFrame(frame);
      root.removeEventListener("scroll", onScroll);
      root.removeEventListener("scrollend", onScrollEnd as EventListener);
      root.removeEventListener("touchstart", onTouchStart);
      root.removeEventListener("touchend", onTouchEnd);
      root.removeEventListener("touchcancel", onTouchEnd);
      window.removeEventListener("resize", syncFromScroll);
      if (settleTimerRef.current) window.clearTimeout(settleTimerRef.current);
      if (scrollRafRef.current != null) {
        window.cancelAnimationFrame(scrollRafRef.current);
      }
    };
  }, [active, applyFocusScales, settleLoop, syncFromScroll]);

  const scrollByDir = useCallback(
    (dir: -1 | 1) => {
      if (total === 0) return;
      const current = closestSlideIndex();
      const next = current + dir;
      const max = total * LOOP_COPIES - 1;
      if (next < 0 || next > max) return;
      scrollSlideIntoView(next, "smooth");
      const logical = ((next % total) + total) % total;
      const id = pieces[logical]?.id;
      if (id) {
        setFocusId(id);
        // Continuous rAF scale follows the smooth scroll; settle commits active.
      }
    },
    [closestSlideIndex, pieces, scrollSlideIntoView, total],
  );

  /** Arrow keys when the rack stage is ≥50% in view — never trap page scroll. */
  useEffect(() => {
    if (!active) return;
    const stage = stageRef.current;
    if (!stage) return;
    let inView = false;
    const setApparelRackActive = (on: boolean) => {
      if (typeof document === "undefined") return;
      if (on) document.documentElement.dataset.apparelRackActive = "1";
      else delete document.documentElement.dataset.apparelRackActive;
    };
    const io = new IntersectionObserver(
      ([entry]) => {
        inView = Boolean(entry && entry.intersectionRatio >= 0.5);
        setApparelRackActive(inView);
      },
      { threshold: [0, 0.5, 1] },
    );
    io.observe(stage);
    const onKey = (e: KeyboardEvent) => {
      if (!inView) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        scrollByDir(-1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        scrollByDir(1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      io.disconnect();
      window.removeEventListener("keydown", onKey);
      setApparelRackActive(false);
    };
  }, [active, scrollByDir]);

  /** Mouse-only drag. Touch uses native horizontal overflow + snap. */
  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest(".handrail-nav, .handrail-shop")) return;
    const root = scrollRef.current;
    if (!root) return;
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startScroll: root.scrollLeft,
      moved: false,
    };
    root.dataset.dragging = "0";
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    const root = scrollRef.current;
    if (!drag || !root || drag.pointerId !== e.pointerId) return;
    if (e.pointerType !== "mouse") return;
    const dx = e.clientX - drag.startX;
    if (!drag.moved && Math.abs(dx) > 6) {
      drag.moved = true;
      root.dataset.dragging = "1";
      try {
        root.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }
    if (!drag.moved) return;
    root.scrollLeft = drag.startScroll - dx;
  };

  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    const root = scrollRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    if (root?.hasPointerCapture?.(e.pointerId)) {
      root.releasePointerCapture(e.pointerId);
    }
    const wasDragging = drag.moved;
    dragRef.current = null;
    window.setTimeout(() => {
      if (root) root.dataset.dragging = "0";
    }, 0);
    if (wasDragging) syncFromScroll();
  };

  function onPieceNavigate(e: ReactMouseEvent<HTMLAnchorElement>) {
    // Only block navigation when the rail was actually dragged.
    // Never wait on settle timers or router.push.
    const root = scrollRef.current;
    if (root?.dataset.dragging === "1") {
      e.preventDefault();
    }
  }

  if (!active || pieces.length === 0) return null;

  return (
    <div className="handrail" data-apparel-white-stage="">
      <header className="handrail-header">
        <p className="handrail-kicker">
          <span>New Collection</span>
          <span className="handrail-kicker__sep" aria-hidden>
            |
          </span>
          <span>Apparel</span>
        </p>
      </header>

      <div className="handrail-stage" ref={stageRef}>
        <button
          type="button"
          className="handrail-nav handrail-nav--prev"
          aria-label="Previous apparel"
          onClick={() => scrollByDir(-1)}
        >
          <CarouselChevron direction="prev" />
        </button>
        <button
          type="button"
          className="handrail-nav handrail-nav--next"
          aria-label="Next apparel"
          onClick={() => scrollByDir(1)}
        >
          <CarouselChevron direction="next" />
        </button>

        <div
          className="handrail-scroll"
          ref={scrollRef}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          <div className="handrail-track">
            <div
              className="handrail-pieces"
              role="list"
              aria-label="Apparel collection"
            >
              {loopSlides.map(({ piece, key, copy }, slideIndex) => {
                const logical = slideIndex % total;
                const isActive = logical === activeIndex && copy === 1;
                const light =
                  piece.color === "white" ||
                  piece.color === "grey" ||
                  piece.color === "gray";
                const href = showroomApparelHref(piece);
                const hoodie =
                  piece.productSlug.includes("hoodie") ||
                  /hoodie|sweater|fleece/i.test(piece.name);

                return (
                  <div
                    key={key}
                    data-apparel-slide=""
                    data-copy={copy}
                    data-piece-id={piece.id}
                    data-slide-key={key}
                    ref={(node) => setItemRef(key, node)}
                    role="listitem"
                    className={[
                      "handrail-piece",
                      isActive ? "handrail-piece--active" : "",
                      hoodie ? "handrail-piece--hoodie" : "handrail-piece--tee",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                    onMouseEnter={() => {
                      if (copy === 1) setHoverId(piece.id);
                    }}
                    onMouseLeave={() => {
                      if (copy === 1) setHoverId(null);
                    }}
                    onFocus={() => {
                      if (copy === 1) setHoverId(piece.id);
                    }}
                    onBlur={() => {
                      if (copy === 1) setHoverId(null);
                    }}
                  >
                    <Link
                      href={href}
                      prefetch
                      className="handrail-piece__hit cursor-pointer"
                      onClick={onPieceNavigate}
                      onPointerEnter={() => {
                        try {
                          router.prefetch(href);
                        } catch {
                          // ignore
                        }
                      }}
                      aria-label={`Shop ${piece.name} ${footwearColorLabel(piece.color)}`}
                    >
                      <span className="handrail-piece__stack">
                        <span
                          ref={(node) => setVisualRef(key, node)}
                          className="handrail-piece__visual"
                        >
                          <span
                            className={`handrail-garment${
                              light ? " handrail-garment--light" : ""
                            }`}
                          >
                            <Image
                              src={piece.frontImage}
                              alt=""
                              width={800}
                              height={800}
                              draggable={false}
                              sizes="(max-width: 767px) 42vw, (max-width: 1280px) 18vw, 260px"
                              className="handrail-garment__img"
                              priority={copy === 1 && logical < 3}
                              loading={
                                copy === 1 && logical < 4 ? "eager" : "lazy"
                              }
                              decoding="async"
                            />
                          </span>
                        </span>
                      </span>
                    </Link>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <div className="handrail-caption">
        {focused ? (
          <p className="handrail-caption__name">
            {focused.name}
            {" — "}
            {footwearColorLabel(focused.color)}
          </p>
        ) : null}
      </div>

      <footer className="handrail-bar">
        <div className="handrail-bar__left">
          <p className="handrail-status">
            <span className="handrail-status__hint">
              Swipe the rack · tap a piece to shop
            </span>
          </p>
          <div
            className="handrail-progress"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={0}
            aria-label="Apparel rack scroll position"
          >
            <span
              ref={progressFillRef}
              className="handrail-progress__fill"
              style={{ width: "12%" }}
            />
          </div>
        </div>
        <div className="handrail-bar__right">
          <p className="handrail-tagline">
            Heavyweight cotton &amp; fleece. Cut oversized. Built to last.
          </p>
          {/* Single CTA — /apparel is the listings hub (no duplicate rack). */}
          <Link
            href="/apparel"
            prefetch
            className="handrail-shop"
            aria-label="Shop all apparel"
          >
            Shop Apparel →
          </Link>
        </div>
      </footer>
    </div>
  );
}
