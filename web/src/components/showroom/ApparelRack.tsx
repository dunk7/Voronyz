"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import Link from "next/link";
import {
  SHOWROOM_APPAREL_RAIL,
  showroomApparelHref,
  showroomApparelRailById,
} from "@/lib/showroom";
import { formatCentsAsCurrency } from "@/lib/money";
import { footwearColorLabel } from "@/lib/footwearColors";
import CarouselChevron from "@/components/icons/CarouselChevron";

type Props = {
  active: boolean;
};

/** Spring / damped motion toward a fractional active index. */
const SPRING = 0.18;
const DAMPING = 0.74;
const SETTLE_EPS = 0.001;
const VELOCITY_SNAP = 0.38;
const MAX_VELOCITY = 2.4;
/** Viewport-heights of sticky scroll runway per garment step. */
const SCROLL_VH_PER_STEP = 0.72;

function tagPrice(cents: number) {
  return formatCentsAsCurrency(cents).replace(/\.00$/, "");
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

function isMobileViewport() {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(max-width: 639px)").matches;
}

/** SNUG-style coverflow from fractional offset `o` from the active index. */
function styleFromOffset(o: number, mobile: boolean) {
  const angle = mobile ? 28 : 34;
  const slot = mobile ? 118 : 156;
  const rotateY = clamp(o, -2.4, 2.4) * -angle;
  const abs = Math.abs(o);
  const translateX = o * slot;
  const translateZ = -abs * 110;
  const scale =
    abs < 0.001
      ? 1.22
      : Math.max(0.7, 0.92 - 0.09 * Math.max(0, abs - 1));
  const opacity = Math.max(0.62, 1 - 0.14 * abs);
  const zIndex = Math.round(100 - abs * 12);
  return { rotateY, scale, translateX, translateZ, opacity, zIndex };
}

export default function ApparelRack({ active }: Props) {
  const spacerRef = useRef<HTMLDivElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const visualRefs = useRef<Map<string, HTMLSpanElement>>(new Map());
  const itemRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const initialIndex = Math.max(
    0,
    Math.min(
      Math.floor((SHOWROOM_APPAREL_RAIL.length - 1) / 2),
      SHOWROOM_APPAREL_RAIL.length - 1,
    ),
  );
  const indexRef = useRef(initialIndex);
  const velocityRef = useRef(0);
  const targetIndexRef = useRef(initialIndex);
  const draggingRef = useRef(false);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startIndex: number;
    lastX: number;
    lastT: number;
    moved: boolean;
  } | null>(null);
  const suppressClickRef = useRef(false);
  const rafRef = useRef(0);
  const loopingRef = useRef(false);
  const mobileRef = useRef(false);
  const focusIdRef = useRef(SHOWROOM_APPAREL_RAIL[initialIndex]?.id ?? "");
  const ignoreScrollUntilRef = useRef(0);
  const programmaticScrollRef = useRef(false);
  const seededRunwayRef = useRef(false);

  const [focusId, setFocusId] = useState<string>(
    SHOWROOM_APPAREL_RAIL[initialIndex]?.id ??
      SHOWROOM_APPAREL_RAIL[0]?.id ??
      "",
  );

  const pieces = SHOWROOM_APPAREL_RAIL;
  const focused = showroomApparelRailById(focusId) ?? pieces[0] ?? null;
  const maxIndex = Math.max(0, pieces.length - 1);
  const spacerVh = Math.max(100, 100 + maxIndex * SCROLL_VH_PER_STEP * 100);

  const setItemRef = useCallback((id: string, node: HTMLDivElement | null) => {
    if (node) itemRefs.current.set(id, node);
    else itemRefs.current.delete(id);
  }, []);

  const setVisualRef = useCallback((id: string, node: HTMLSpanElement | null) => {
    if (node) visualRefs.current.set(id, node);
    else visualRefs.current.delete(id);
  }, []);

  const applyAll = useCallback(
    (frac: number) => {
      const mobile = mobileRef.current;
      pieces.forEach((piece, i) => {
        const o = i - frac;
        const m = styleFromOffset(o, mobile);
        const visual = visualRefs.current.get(piece.id);
        const node = itemRefs.current.get(piece.id);
        // translateX on the piece moves the hit box with the garment so side
        // clicks land on the shirt you see — not a stacked center ghost.
        if (node) {
          node.style.transform = `translate3d(${m.translateX}px,0,0)`;
          node.style.zIndex = String(m.zIndex);
          node.style.opacity = String(m.opacity);
          node.classList.toggle(
            "thrifting-piece--active",
            Math.round(frac) === i,
          );
        }
        if (visual) {
          visual.style.transform = `translate3d(0,0,${m.translateZ}px) rotateY(${m.rotateY}deg) scale(${m.scale})`;
        }
      });

      const nearest = clamp(Math.round(frac), 0, maxIndex);
      const nearestId = pieces[nearest]?.id ?? "";
      if (nearestId && nearestId !== focusIdRef.current) {
        focusIdRef.current = nearestId;
        setFocusId(nearestId);
      }
    },
    [maxIndex, pieces],
  );

  const tick = useCallback(() => {
    loopingRef.current = true;

    if (!draggingRef.current) {
      const target = targetIndexRef.current;
      const cur = indexRef.current;
      const force = (target - cur) * SPRING;
      velocityRef.current = clamp(
        (velocityRef.current + force) * DAMPING,
        -MAX_VELOCITY,
        MAX_VELOCITY,
      );
      indexRef.current = cur + velocityRef.current;

      if (
        Math.abs(target - indexRef.current) < SETTLE_EPS &&
        Math.abs(velocityRef.current) < SETTLE_EPS
      ) {
        indexRef.current = target;
        velocityRef.current = 0;
      }
    }

    indexRef.current = clamp(indexRef.current, 0, maxIndex);
    applyAll(indexRef.current);

    const settling =
      Math.abs(targetIndexRef.current - indexRef.current) > SETTLE_EPS ||
      Math.abs(velocityRef.current) > SETTLE_EPS ||
      draggingRef.current;

    if (settling) {
      rafRef.current = requestAnimationFrame(tick);
    } else {
      loopingRef.current = false;
      rafRef.current = 0;
    }
  }, [applyAll, maxIndex]);

  const kickLoop = useCallback(() => {
    if (loopingRef.current) return;
    rafRef.current = requestAnimationFrame(tick);
  }, [tick]);

  /** Align the sticky page-scroll runway with a discrete garment index. */
  const syncSpacerToIndex = useCallback(
    (index: number, behavior: ScrollBehavior = "smooth") => {
      const spacer = spacerRef.current;
      if (!spacer || typeof window === "undefined" || maxIndex === 0) return;
      const rect = spacer.getBoundingClientRect();
      // Only retarget page scroll once the runway is in play (sticky pinned
      // or about to pin). Avoid jumping the page while the rack is still below.
      if (rect.top > window.innerHeight * 0.55) return;

      const pageTop = window.scrollY + rect.top;
      const range = Math.max(1, spacer.offsetHeight - window.innerHeight);
      const progress = clamp(index, 0, maxIndex) / maxIndex;
      programmaticScrollRef.current = true;
      ignoreScrollUntilRef.current = performance.now() + 480;
      window.scrollTo({ top: pageTop + progress * range, behavior });
      window.setTimeout(() => {
        programmaticScrollRef.current = false;
      }, behavior === "smooth" ? 520 : 80);
    },
    [maxIndex],
  );

  const snapTo = useCallback(
    (index: number) => {
      const next = clamp(Math.round(index), 0, maxIndex);
      targetIndexRef.current = next;
      kickLoop();
      syncSpacerToIndex(next, "smooth");
    },
    [kickLoop, maxIndex, syncSpacerToIndex],
  );

  /**
   * Before the sticky pins, jump the page so the runway opens on the middle
   * garment — otherwise scrolled=0 maps to index 0 and empties the left half.
   */
  const seedRunwayToMiddle = useCallback(() => {
    if (seededRunwayRef.current || maxIndex === 0) return;
    const spacer = spacerRef.current;
    if (!spacer || typeof window === "undefined") return;
    const rect = spacer.getBoundingClientRect();
    // Seed once the spacer top is approaching the viewport top.
    if (rect.top > window.innerHeight * 0.4 || rect.top < -8) return;

    seededRunwayRef.current = true;
    const pageTop = window.scrollY + rect.top;
    const range = Math.max(1, spacer.offsetHeight - window.innerHeight);
    const progress = initialIndex / maxIndex;
    programmaticScrollRef.current = true;
    ignoreScrollUntilRef.current = performance.now() + 120;
    window.scrollTo({ top: pageTop + progress * range, behavior: "auto" });
    indexRef.current = initialIndex;
    targetIndexRef.current = initialIndex;
    applyAll(initialIndex);
    requestAnimationFrame(() => {
      programmaticScrollRef.current = false;
    });
  }, [applyAll, initialIndex, maxIndex]);

  /**
   * Drive fractional index from sticky scroll progress through the spacer.
   * Only while the section is actually pinned — never force index 0 before
   * the user reaches the rack (that emptied the left half of the stage).
   */
  const syncFromPageScroll = useCallback(() => {
    if (draggingRef.current) return;
    if (programmaticScrollRef.current) return;
    if (performance.now() < ignoreScrollUntilRef.current) return;
    const spacer = spacerRef.current;
    if (!spacer || typeof window === "undefined") return;

    seedRunwayToMiddle();

    const rect = spacer.getBoundingClientRect();
    const range = Math.max(1, spacer.offsetHeight - window.innerHeight);

    // Not yet sticky — leave the centered middle garment alone.
    if (rect.top > 1) return;

    const scrolled = clamp(-rect.top, 0, range);
    const progress = scrolled / range;
    const frac = progress * maxIndex;

    indexRef.current = frac;
    targetIndexRef.current = clamp(Math.round(frac), 0, maxIndex);
    velocityRef.current = 0;
    applyAll(frac);
  }, [applyAll, maxIndex, seedRunwayToMiddle]);

  useEffect(() => {
    if (!active) return;
    mobileRef.current = isMobileViewport();
    const idx = clamp(
      Math.floor((pieces.length - 1) / 2),
      0,
      Math.max(0, pieces.length - 1),
    );
    const id = pieces[idx]?.id;
    if (!id) return;
    focusIdRef.current = id;
    setFocusId(id);
    indexRef.current = idx;
    targetIndexRef.current = idx;
    velocityRef.current = 0;
    applyAll(idx);
    requestAnimationFrame(() => applyAll(idx));
  }, [active, applyAll, pieces]);

  useEffect(() => {
    if (!active) return;
    const onResize = () => {
      mobileRef.current = isMobileViewport();
      applyAll(indexRef.current);
      kickLoop();
    };
    const onScroll = () => syncFromPageScroll();
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onScroll, { passive: true });
    kickLoop();
    syncFromPageScroll();
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      loopingRef.current = false;
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onScroll);
    };
  }, [active, applyAll, kickLoop, syncFromPageScroll]);

  const scrollByDir = useCallback(
    (dir: -1 | 1) => {
      snapTo(targetIndexRef.current + dir);
    },
    [snapTo],
  );

  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      const sticky = stickyRef.current;
      if (!sticky) return;
      const rect = sticky.getBoundingClientRect();
      if (rect.bottom < 80 || rect.top > window.innerHeight - 80) return;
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

  const clearDrag = useCallback(() => {
    draggingRef.current = false;
    dragRef.current = null;
  }, []);

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest(".thrifting-nav, .thrifting-cta, .thrifting-shop")) {
      return;
    }
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startIndex: indexRef.current,
      lastX: e.clientX,
      lastT: performance.now(),
      moved: false,
    };
    velocityRef.current = 0;
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const dx = e.clientX - drag.startX;
    if (!drag.moved && Math.abs(dx) > 4) {
      drag.moved = true;
      draggingRef.current = true;
      suppressClickRef.current = true;
      try {
        // Capture only after drag starts — earlier capture steals the click
        // target away from side-garment links.
        stageRef.current?.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }
    if (!drag.moved) return;
    e.preventDefault();

    const width = stageRef.current?.clientWidth || 360;
    const slot = Math.max(width * 0.28, 110);
    const next = clamp(drag.startIndex - dx / slot, 0, maxIndex);
    indexRef.current = next;

    const now = performance.now();
    const dt = Math.max(12, now - drag.lastT);
    const vx = (e.clientX - drag.lastX) / dt;
    velocityRef.current = clamp(-vx * 0.55, -MAX_VELOCITY, MAX_VELOCITY);
    drag.lastX = e.clientX;
    drag.lastT = now;
    applyAll(next);
  };

  const endDrag = (e: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    if (stageRef.current?.hasPointerCapture?.(e.pointerId)) {
      try {
        stageRef.current.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }
    const wasDragging = drag.moved;
    clearDrag();
    if (wasDragging) {
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 0);
      const projected = indexRef.current + velocityRef.current * VELOCITY_SNAP;
      snapTo(projected);
    } else {
      suppressClickRef.current = false;
    }
    kickLoop();
  };

  const onDragStartCapture = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
  };

  function onPieceClick(e: ReactMouseEvent<HTMLAnchorElement>, index: number) {
    if (suppressClickRef.current) {
      e.preventDefault();
      return;
    }
    const id = pieces[index]?.id;
    if (id && id !== focusIdRef.current) {
      e.preventDefault();
      snapTo(index);
    }
  }

  if (!active || pieces.length === 0) return null;

  return (
    <div
      className="thrifting-sticky-spacer"
      ref={spacerRef}
      style={{ height: `${spacerVh}vh` }}
    >
      <div className="thrifting-sticky" ref={stickyRef}>
        <div className="thrifting">
          <header className="thrifting-header">
            <p className="thrifting-kicker">
              <span>New Collection</span>
              <span className="thrifting-kicker__sep" aria-hidden>
                |
              </span>
              <span>Apparel</span>
            </p>
          </header>

          {/*
            Pointer handlers live on the stage — the same node that takes
            setPointerCapture — so move/up always reach our drag logic.
          */}
          <div
            className="thrifting-stage"
            data-apparel-white-stage=""
            ref={stageRef}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onDragStartCapture={onDragStartCapture}
          >
            <button
              type="button"
              className="thrifting-nav thrifting-nav--prev"
              aria-label="Previous apparel"
              onClick={() => scrollByDir(-1)}
            >
              <CarouselChevron direction="prev" />
            </button>
            <button
              type="button"
              className="thrifting-nav thrifting-nav--next"
              aria-label="Next apparel"
              onClick={() => scrollByDir(1)}
            >
              <CarouselChevron direction="next" />
            </button>

            <div className="thrifting-scroll">
              <div className="thrifting-track">
                <div
                  className="thrifting-pieces"
                  role="list"
                  aria-label="Apparel collection"
                >
                  {pieces.map((piece, index) => {
                    const light =
                      piece.color === "white" ||
                      piece.color === "grey" ||
                      piece.color === "gray";
                    const whiteTee =
                      piece.color === "white" &&
                      !piece.productSlug.includes("hoodie") &&
                      !/hoodie|sweater|fleece/i.test(piece.name);
                    const href = showroomApparelHref(piece);
                    const hoodie =
                      piece.productSlug.includes("hoodie") ||
                      /hoodie|sweater|fleece/i.test(piece.name);

                    return (
                      <div
                        key={piece.id}
                        ref={(node) => setItemRef(piece.id, node)}
                        role="listitem"
                        className={[
                          "thrifting-piece",
                          hoodie
                            ? "thrifting-piece--hoodie"
                            : "thrifting-piece--tee",
                          whiteTee ? "thrifting-piece--white-tee" : "",
                        ]
                          .filter(Boolean)
                          .join(" ")}
                      >
                        <Link
                          href={href}
                          className="thrifting-piece__hit"
                          draggable={false}
                          onDragStart={(e) => e.preventDefault()}
                          onClick={(e) => onPieceClick(e, index)}
                          aria-label={`Shop ${piece.name} ${footwearColorLabel(piece.color)}, ${tagPrice(piece.priceCents)}`}
                        >
                          <span
                            className="thrifting-piece__visual"
                            ref={(node) => setVisualRef(piece.id, node)}
                          >
                            <span
                              className={`thrifting-garment${light ? " thrifting-garment--light" : ""}`}
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={piece.frontImage}
                                alt=""
                                width={480}
                                height={640}
                                draggable={false}
                                loading="eager"
                                decoding="sync"
                                fetchPriority="high"
                              />
                              <span className="thrifting-floor-shadow" aria-hidden />
                              <span
                                className="thrifting-contact-shadow"
                                aria-hidden
                              />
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

          <div className="thrifting-caption">
            {focused ? (
              <>
                <p className="thrifting-caption__name">
                  {focused.name}
                  {" — "}
                  {footwearColorLabel(focused.color)}
                  <span className="thrifting-caption__price">
                    {" "}
                    {tagPrice(focused.priceCents)}
                  </span>
                </p>
                <Link href="/apparel" className="thrifting-cta">
                  View All Apparel
                </Link>
              </>
            ) : null}
          </div>

          <div className="thrifting-bar">
            <p className="thrifting-tagline">
              Heavyweight cotton &amp; fleece. Cut oversized. Built to last.
            </p>
            <Link href="/apparel" className="thrifting-shop">
              Shop the Collection →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
