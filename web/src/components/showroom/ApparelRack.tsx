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
import Image from "next/image";
import { useRouter } from "next/navigation";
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
const SPRING = 0.16;
const DAMPING = 0.78;
const SETTLE_EPS = 0.0012;
const VELOCITY_SNAP = 0.55;
/**
 * Vertical scrub distance (px) per garment step while sticky.
 * Keep tight so LISTINGS follows without a multi-viewport blank void
 * (~800px scrub for 6 pieces instead of ~2800px).
 */
const SCRUB_PX_PER_STEP = 160;
/** Sticky offset under the site header. */
const STICKY_TOP_PX = 0;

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
  const angle = mobile ? 22 : 26;
  const slot = mobile ? 108 : 176;
  const rotateY = clamp(o, -2.2, 2.2) * -angle;
  const abs = Math.abs(o);
  const translateX = o * slot;
  const translateZ = -abs * 90;
  const scale =
    abs < 0.001
      ? 1.18
      : Math.max(0.72, 0.94 - 0.08 * Math.max(0, abs - 1));
  /* Hide far side pieces so the visible fan stays balanced around center. */
  const opacity = abs > 2.15 ? 0 : Math.max(0.55, 1 - 0.12 * abs);
  const zIndex = Math.round(100 - abs * 12);
  const pointerEvents = abs > 2.15 ? "none" : "auto";
  return { rotateY, scale, translateX, translateZ, opacity, zIndex, pointerEvents };
}

export default function ApparelRack({ active }: Props) {
  const router = useRouter();
  const trackRef = useRef<HTMLDivElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  /** Transform + hit target live on the piece itself (not an inner visual span). */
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
  /** True while arrows / click-to-center own the index (ignore scroll drive briefly). */
  const interactionLockRef = useRef(false);
  const programmaticScrollRef = useRef(false);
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

  const [focusId, setFocusId] = useState<string>(
    SHOWROOM_APPAREL_RAIL[initialIndex]?.id ??
      SHOWROOM_APPAREL_RAIL[0]?.id ??
      "",
  );

  const pieces = SHOWROOM_APPAREL_RAIL;
  const focused = showroomApparelRailById(focusId) ?? pieces[0] ?? null;
  const maxIndex = Math.max(0, pieces.length - 1);
  const scrubHeight = Math.max(1, maxIndex) * SCRUB_PX_PER_STEP;
  const focusIndex = Math.max(
    0,
    pieces.findIndex((p) => p.id === focusId),
  );
  const atStart = focusIndex <= 0;
  const atEnd = focusIndex >= maxIndex;

  const setItemRef = useCallback((id: string, node: HTMLDivElement | null) => {
    if (node) itemRefs.current.set(id, node);
    else itemRefs.current.delete(id);
  }, []);

  const applyAll = useCallback(
    (frac: number) => {
      const mobile = mobileRef.current;
      pieces.forEach((piece, i) => {
        const o = i - frac;
        const m = styleFromOffset(o, mobile);
        const node = itemRefs.current.get(piece.id);
        if (node) {
          // Transform the interactive piece so hit-testing matches the 3D slot.
          node.style.transform = `translate3d(${m.translateX}px,0,${m.translateZ}px) rotateY(${m.rotateY}deg) scale(${m.scale})`;
          node.style.opacity = String(m.opacity);
          node.style.zIndex = String(m.zIndex);
          node.style.pointerEvents = m.pointerEvents;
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
      velocityRef.current = (velocityRef.current + force) * DAMPING;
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

  const progressFromScroll = useCallback(() => {
    const track = trackRef.current;
    if (!track || typeof window === "undefined") return 0.5;
    const rect = track.getBoundingClientRect();
    const travel = Math.max(1, track.offsetHeight - window.innerHeight);
    // 0 when sticky engages (track top at sticky offset); 1 when track ends.
    const raw = (STICKY_TOP_PX - rect.top) / travel;
    return clamp(raw, 0, 1);
  }, []);

  const scrollWindowToIndex = useCallback(
    (index: number) => {
      const track = trackRef.current;
      if (!track || typeof window === "undefined") return;
      const travel = Math.max(1, track.offsetHeight - window.innerHeight);
      const p = maxIndex <= 0 ? 0 : clamp(index, 0, maxIndex) / maxIndex;
      const trackTop = window.scrollY + track.getBoundingClientRect().top;
      const y = trackTop - STICKY_TOP_PX + p * travel;
      programmaticScrollRef.current = true;
      window.scrollTo({ top: y, behavior: "smooth" });
      window.setTimeout(() => {
        programmaticScrollRef.current = false;
      }, 450);
    },
    [maxIndex],
  );

  const snapTo = useCallback(
    (index: number, opts?: { syncScroll?: boolean }) => {
      const next = clamp(Math.round(index), 0, maxIndex);
      targetIndexRef.current = next;
      interactionLockRef.current = true;
      kickLoop();
      if (opts?.syncScroll !== false) {
        scrollWindowToIndex(next);
      }
      window.setTimeout(() => {
        interactionLockRef.current = false;
      }, 500);
    },
    [kickLoop, maxIndex, scrollWindowToIndex],
  );

  /** Page-scroll driven progression through the sticky scrub track. */
  useEffect(() => {
    if (!active) return;

    const syncFromScroll = () => {
      if (draggingRef.current || interactionLockRef.current) return;
      if (programmaticScrollRef.current) return;
      const p = progressFromScroll();
      const frac = p * maxIndex;
      indexRef.current = frac;
      targetIndexRef.current = frac;
      velocityRef.current = 0;
      applyAll(frac);
    };

    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        syncFromScroll();
      });
    };

    syncFromScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [active, applyAll, maxIndex, progressFromScroll]);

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
    window.addEventListener("resize", onResize);
    kickLoop();
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      loopingRef.current = false;
      window.removeEventListener("resize", onResize);
    };
  }, [active, applyAll, kickLoop]);

  const scrollByDir = useCallback(
    (dir: -1 | 1) => {
      snapTo(targetIndexRef.current + dir);
    },
    [snapTo],
  );

  /** Arrow keys when the sticky rack panel is ≥50% in view (not gated on focus). */
  useEffect(() => {
    if (!active) return;
    const sticky = stickyRef.current;
    if (!sticky) return;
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
    io.observe(sticky);
    const onKey = (e: KeyboardEvent) => {
      if (!inView) return;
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

  /**
   * Non-passive wheel listener — React's synthetic onWheel is passive and
   * cannot preventDefault (mobile console error). Horizontal wheel nudges the
   * rack; vertical wheel is left alone so page sticky-scrub drives progression
   * without preventDefault.
   */
  useEffect(() => {
    if (!active) return;
    const el = scrollRef.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      const absX = Math.abs(e.deltaX);
      const absY = Math.abs(e.deltaY);
      if (absX < 2 && absY < 2) return;

      // Dominant horizontal → nudge coverflow (need preventDefault so trackpads
      // don't also scroll the page sideways). Vertical → sticky scrub handles it.
      if (absX <= absY) return;

      e.preventDefault();
      interactionLockRef.current = true;
      indexRef.current = clamp(indexRef.current + e.deltaX * 0.0045, 0, maxIndex);
      targetIndexRef.current = clamp(
        Math.round(indexRef.current + Math.sign(e.deltaX) * 0.15),
        0,
        maxIndex,
      );
      velocityRef.current = e.deltaX * 0.0008;
      kickLoop();
      window.setTimeout(() => {
        interactionLockRef.current = false;
        scrollWindowToIndex(targetIndexRef.current);
      }, 280);
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [active, kickLoop, maxIndex, scrollWindowToIndex]);

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest(".thrifting-nav, .thrifting-cta, .thrifting-shop")) return;
    // Record intent only — do not capture or mark dragging until the 6px
    // threshold, so clicks on a.thrifting-piece__hit still fire.
    draggingRef.current = false;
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
    if (!drag.moved && Math.abs(dx) > 6) {
      drag.moved = true;
      draggingRef.current = true;
      suppressClickRef.current = true;
      interactionLockRef.current = true;
      // Capture on .thrifting-scroll (this element) — NOT the parent stage —
      // so pointermove/up still reach the scroll handlers after a real drag.
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }
    if (!drag.moved) return;

    const width = stageRef.current?.clientWidth || 360;
    const slot = Math.max(width * 0.22, 96);
    const next = clamp(drag.startIndex - dx / slot, 0, maxIndex);
    indexRef.current = next;

    const now = performance.now();
    const dt = Math.max(8, now - drag.lastT);
    const vx = (e.clientX - drag.lastX) / dt;
    velocityRef.current = -vx * (slot / 16);
    drag.lastX = e.clientX;
    drag.lastT = now;
    applyAll(next);
    kickLoop();
  };

  /** Resolve the garment under a point — 3D coverflow hit-testing is unreliable. */
  const pieceIndexFromPoint = useCallback(
    (clientX: number, clientY: number) => {
      if (typeof document === "undefined") return -1;
      const stack = document.elementsFromPoint(clientX, clientY);
      for (const el of stack) {
        const hit =
          el instanceof Element
            ? el.closest(".thrifting-piece__hit")
            : null;
        if (!hit) continue;
        const piece = hit.closest(".thrifting-piece");
        if (!piece) continue;
        for (let i = 0; i < pieces.length; i++) {
          const id = pieces[i]?.id;
          if (id && itemRefs.current.get(id) === piece) return i;
        }
      }
      return -1;
    },
    [pieces],
  );

  const activatePieceAt = useCallback(
    (index: number) => {
      const id = pieces[index]?.id;
      if (!id) return;
      if (id !== focusIdRef.current) {
        snapTo(index);
        return;
      }
      // Centered garment → open its PDP.
      const href = showroomApparelHref(pieces[index]!);
      if (href) router.push(href);
    },
    [pieces, router, snapTo],
  );

  const endDrag = (e: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    draggingRef.current = false;
    if (drag.moved) {
      suppressClickRef.current = true;
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 0);
      const projected = indexRef.current + velocityRef.current * VELOCITY_SNAP;
      snapTo(projected, { syncScroll: true });
    } else {
      // Tap/click without drag — resolve via elementsFromPoint so side
      // garments center and the centered garment navigates to its PDP even
      // when CSS 3D coverflow steals the native click target.
      suppressClickRef.current = true;
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 0);
      const index = pieceIndexFromPoint(e.clientX, e.clientY);
      if (index >= 0) activatePieceAt(index);
      interactionLockRef.current = false;
    }
    dragRef.current = null;
    kickLoop();
  };

  function onPieceClick(e: ReactMouseEvent<HTMLAnchorElement>, index: number) {
    // Pointerup already handled activation; ignore the synthetic click that
    // follows (or any click after a drag).
    if (suppressClickRef.current || dragRef.current?.moved) {
      e.preventDefault();
      return;
    }
    e.preventDefault();
    activatePieceAt(index);
  }

  if (!active || pieces.length === 0) return null;

  return (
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

      {/* Tall scrub track — vertical page scroll drives coverflow index. */}
      <div
        className="thrifting-scroll-track"
        ref={trackRef}
        style={{ height: `calc(100svh + ${scrubHeight}px)` }}
      >
        <div
          className="thrifting-sticky"
          ref={stickyRef}
          style={{ top: STICKY_TOP_PX }}
        >
          <div className="thrifting-stage" data-apparel-white-stage="" ref={stageRef}>
            <button
              type="button"
              className="thrifting-nav thrifting-nav--prev"
              aria-label="Previous apparel"
              aria-disabled={atStart}
              data-at-end={atStart ? "true" : undefined}
              onClick={() => scrollByDir(-1)}
            >
              <CarouselChevron direction="prev" />
            </button>
            <button
              type="button"
              className="thrifting-nav thrifting-nav--next"
              aria-label="Next apparel"
              aria-disabled={atEnd}
              data-at-end={atEnd ? "true" : undefined}
              onClick={() => scrollByDir(1)}
            >
              <CarouselChevron direction="next" />
            </button>

            <div
              className="thrifting-scroll"
              ref={scrollRef}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
            >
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
                const href = showroomApparelHref(piece);
                const hoodie =
                  piece.productSlug.includes("hoodie") ||
                  /hoodie|sweater|fleece/i.test(piece.name);
                const whiteTee =
                  piece.color === "white" && !hoodie;
                const whiteHoodie = piece.color === "white" && hoodie;

                return (
                  <div
                    key={piece.id}
                    ref={(node) => setItemRef(piece.id, node)}
                    role="listitem"
                    className={[
                      "thrifting-piece",
                      hoodie ? "thrifting-piece--hoodie" : "thrifting-piece--tee",
                      whiteTee ? "thrifting-piece--white-tee" : "",
                      whiteHoodie ? "thrifting-piece--white-hoodie" : "",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                  >
                        <Link
                          href={href}
                          className="thrifting-piece__hit"
                          onClick={(e) => onPieceClick(e, index)}
                          aria-label={`Shop ${piece.name} ${footwearColorLabel(piece.color)}, ${tagPrice(piece.priceCents)}`}
                        >
                          <span className="thrifting-piece__visual">
                            <span
                              className={`thrifting-garment${light ? " thrifting-garment--light" : ""}`}
                            >
                              <Image
                                src={piece.frontImage}
                                alt={piece.alt}
                                width={480}
                                height={640}
                                draggable={false}
                                sizes="(max-width: 767px) 42vw, (max-width: 1280px) 18vw, 260px"
                                className="h-full w-full"
                                priority={index < 3}
                              />
                              <span className="thrifting-floor-shadow" aria-hidden />
                              <span className="thrifting-contact-shadow" aria-hidden />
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
        </div>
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
  );
}
