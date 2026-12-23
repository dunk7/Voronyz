"use client";

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type WheelEvent as ReactWheelEvent,
} from "react";
import Link from "next/link";
import {
  SHOWROOM_APPAREL_RAIL,
  showroomApparelHref,
  showroomApparelRailById,
} from "@/lib/showroom";
import { formatCentsAsCurrency } from "@/lib/money";
import { footwearColorLabel } from "@/lib/footwearColors";

type Props = {
  active: boolean;
};

/** True 3D side-view until focused — then opens to face you (no CSS skew). */
const PROFILE_ROTATE = 42;
const PROFILE_DEPTH = 28;
const PROFILE_SCALE = 0.92;
const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

function isHoodiePiece(piece: { productSlug: string; name: string }) {
  return (
    piece.productSlug.includes("hoodie") ||
    /hoodie|sweater|fleece/i.test(piece.name)
  );
}

function tagPrice(cents: number) {
  return formatCentsAsCurrency(cents).replace(/\.00$/, "");
}

/** Realistic dark walnut + brushed steel boutique hanger. */
function BoutiqueHanger() {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className="handrail-hanger-img"
      src="/apparel/hanger.webp"
      alt=""
      draggable={false}
      aria-hidden
    />
  );
}

/** Completely straight brushed-metal boutique hanging bar. */
function StraightRail({ width }: { width: number }) {
  const uid = useId().replace(/:/g, "");
  const w = Math.max(width, 800);
  const y = 28;

  return (
    <svg
      className="handrail-curve"
      viewBox={`0 0 ${w} 56`}
      width={w}
      height={56}
      preserveAspectRatio="none"
      aria-hidden
      focusable="false"
    >
      <defs>
        <linearGradient id={`${uid}-metal`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f4f3ef" />
          <stop offset="35%" stopColor="#c9c7c1" />
          <stop offset="55%" stopColor="#8f8d87" />
          <stop offset="78%" stopColor="#d2d0ca" />
          <stop offset="100%" stopColor="#a8a69f" />
        </linearGradient>
        <filter id={`${uid}-soft`} x="-2%" y="-80%" width="104%" height="260%">
          <feDropShadow
            dx="0"
            dy="3"
            stdDeviation="2.5"
            floodColor="#000"
            floodOpacity="0.16"
          />
        </filter>
      </defs>
      <line
        x1="4"
        y1={y}
        x2={w - 4}
        y2={y}
        stroke={`url(#${uid}-metal)`}
        strokeWidth="3.2"
        strokeLinecap="round"
        filter={`url(#${uid}-soft)`}
      />
      <line
        x1="4"
        y1={y - 1.1}
        x2={w - 4}
        y2={y - 1.1}
        stroke="rgba(255,255,255,0.55)"
        strokeWidth="1"
        strokeLinecap="round"
        opacity="0.85"
      />
    </svg>
  );
}

export default function ApparelRack({ active }: Props) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const railWrapRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startScroll: number;
    moved: boolean;
  } | null>(null);
  const suppressClickRef = useRef(false);

  const [hoverId, setHoverId] = useState<string | null>(null);
  const [focusId, setFocusId] = useState<string>(
    SHOWROOM_APPAREL_RAIL[0]?.id ?? "",
  );
  const [trackWidth, setTrackWidth] = useState(1200);
  const [progress, setProgress] = useState(0);

  const pieces = SHOWROOM_APPAREL_RAIL;
  const focused = useMemo(
    () => showroomApparelRailById(hoverId ?? focusId) ?? pieces[0] ?? null,
    [hoverId, focusId, pieces],
  );

  const setItemRef = useCallback((id: string, node: HTMLDivElement | null) => {
    if (node) itemRefs.current.set(id, node);
    else itemRefs.current.delete(id);
  }, []);

  const syncFromScroll = useCallback(() => {
    const root = scrollRef.current;
    if (!root) return;

    const max = root.scrollWidth - root.clientWidth;
    setProgress(max > 0 ? root.scrollLeft / max : 0);

    const rootRect = root.getBoundingClientRect();
    const centerX = rootRect.left + rootRect.width / 2;
    let bestId = "";
    let bestDist = Number.POSITIVE_INFINITY;

    for (const [id, node] of itemRefs.current) {
      const rect = node.getBoundingClientRect();
      const mid = rect.left + rect.width / 2;
      const dist = Math.abs(mid - centerX);
      if (dist < bestDist) {
        bestDist = dist;
        bestId = id;
      }
    }
    if (bestId) setFocusId((prev) => (prev === bestId ? prev : bestId));
  }, []);

  // Center the second piece on mount / when the section becomes active.
  useEffect(() => {
    if (!active) return;
    const id = pieces[Math.min(1, pieces.length - 1)]?.id;
    if (!id) return;
    const node = itemRefs.current.get(id);
    node?.scrollIntoView({ inline: "center", block: "nearest", behavior: "auto" });
    setFocusId(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional mount/active centering only
  }, [active]);

  useEffect(() => {
    if (!active) return;
    const root = scrollRef.current;
    const track = trackRef.current;
    if (!root) return;

    const measure = () => {
      const rail = railWrapRef.current;
      const railW = rail?.clientWidth ?? track?.scrollWidth ?? root.scrollWidth;
      setTrackWidth(Math.max(railW, 800));
      syncFromScroll();
    };

    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(syncFromScroll);
    };

    measure();
    root.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", measure);
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    if (track && ro) ro.observe(track);

    return () => {
      cancelAnimationFrame(frame);
      root.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", measure);
      ro?.disconnect();
    };
  }, [active, syncFromScroll]);

  const scrollByDir = useCallback((dir: -1 | 1) => {
    const root = scrollRef.current;
    if (!root) return;
    const ids = pieces.map((p) => p.id);
    const current = Math.max(0, ids.indexOf(focusId));
    const nextIndex = Math.max(0, Math.min(ids.length - 1, current + dir));
    const node = itemRefs.current.get(ids[nextIndex]!);
    node?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
  }, [focusId, pieces]);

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

  const onWheel = useCallback((e: ReactWheelEvent<HTMLDivElement>) => {
    const root = scrollRef.current;
    if (!root) return;
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && Math.abs(e.deltaY) > 2) {
      root.scrollLeft += e.deltaY;
    }
  }, []);

  /** Mouse-only drag. Touch uses native pan-x + mandatory snap. */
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
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    const root = scrollRef.current;
    if (!drag || !root || drag.pointerId !== e.pointerId) return;
    if (e.pointerType !== "mouse") return;
    const dx = e.clientX - drag.startX;
    if (!drag.moved && Math.abs(dx) > 6) {
      drag.moved = true;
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
    if (drag.moved) {
      suppressClickRef.current = true;
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 0);
    }
    dragRef.current = null;
  };

  function onPieceNavigate(e: ReactMouseEvent<HTMLAnchorElement>) {
    if (suppressClickRef.current || dragRef.current?.moved) {
      e.preventDefault();
    }
  }

  if (!active || pieces.length === 0) return null;

  const activeId = hoverId ?? focusId;
  const activeIndex = Math.max(0, pieces.findIndex((p) => p.id === activeId));

  return (
    <div className="handrail">
      <header className="handrail-header">
        <p className="handrail-kicker">
          <span>New Collection</span>
          <span className="handrail-kicker__sep" aria-hidden>
            |
          </span>
          <span>Apparel</span>
        </p>
      </header>

      <div className="handrail-stage">
        <button
          type="button"
          className="handrail-nav handrail-nav--prev"
          aria-label="Scroll apparel left"
          onClick={() => scrollByDir(-1)}
        >
          ‹
        </button>
        <button
          type="button"
          className="handrail-nav handrail-nav--next"
          aria-label="Scroll apparel right"
          onClick={() => scrollByDir(1)}
        >
          ›
        </button>

        <div
          className="handrail-scroll"
          ref={scrollRef}
          onWheel={onWheel}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          <div className="handrail-track" ref={trackRef}>
            <div className="handrail-rail-wrap" ref={railWrapRef} aria-hidden>
              <StraightRail width={trackWidth} />
            </div>

            <div className="handrail-pieces" role="list" aria-label="Apparel rail">
              {pieces.map((piece, index) => {
                const isActive = activeId === piece.id;
                const dist = Math.abs(index - activeIndex);
                const spread =
                  hoverId && dist === 1 ? 18 : hoverId && dist === 0 ? 8 : 0;
                const side = index < activeIndex ? -1 : 1;
                const rotateY = isActive ? 0 : PROFILE_ROTATE * side;
                const translateZ = isActive ? 0 : -PROFILE_DEPTH;
                const scale = isActive ? 1 : PROFILE_SCALE;
                const light =
                  piece.color === "white" ||
                  piece.color === "grey" ||
                  piece.color === "gray";
                const hoodie = isHoodiePiece(piece);
                const href = showroomApparelHref(piece);
                const pieceClass = [
                  "handrail-piece",
                  isActive ? "handrail-piece--active" : "",
                  hoodie ? "handrail-piece--hoodie" : "handrail-piece--tee",
                ]
                  .filter(Boolean)
                  .join(" ");

                return (
                  <div
                    key={piece.id}
                    ref={(node) => setItemRef(piece.id, node)}
                    role="listitem"
                    className={pieceClass}
                    style={{
                      ["--handrail-spread" as string]: `${spread}px`,
                    }}
                    onMouseEnter={() => setHoverId(piece.id)}
                    onMouseLeave={() => setHoverId(null)}
                    onFocus={() => setHoverId(piece.id)}
                    onBlur={() => setHoverId(null)}
                  >
                    <Link
                      href={href}
                      className="handrail-piece__hit"
                      onClick={onPieceNavigate}
                      aria-label={`Shop ${piece.name} ${footwearColorLabel(piece.color)}, ${tagPrice(piece.priceCents)}`}
                    >
                      <span className="handrail-piece__stack">
                        <span className="handrail-piece__visual">
                          <span
                            className="handrail-piece__visual-inner"
                            style={{
                              transform: `translateX(${
                                index < activeIndex ? -spread : spread
                              }px) translateZ(${translateZ}px) rotateY(${rotateY}deg) scale(${scale})`,
                              transition: `transform 0.7s ${EASE}`,
                            }}
                          >
                            <span className="handrail-wire" aria-hidden />
                            <span className="handrail-hanger" aria-hidden>
                              <BoutiqueHanger />
                            </span>
                            <span
                              className={`handrail-garment${light ? " handrail-garment--light" : ""}`}
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={piece.frontImage}
                                alt=""
                                draggable={false}
                                loading="eager"
                                decoding="async"
                              />
                            </span>
                          </span>
                        </span>
                        <span
                          className={`handrail-price-tag${isActive ? " handrail-price-tag--active" : ""}`}
                          style={{
                            transform: `translateX(${index < activeIndex ? -spread * 0.35 : spread * 0.35}px)`,
                            transition: `transform 0.7s ${EASE}, opacity 0.35s ease`,
                          }}
                        >
                          {tagPrice(piece.priceCents)}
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

      <div className="handrail-bar">
        <div className="handrail-bar__left">
          <p className="handrail-status">
            {hoverId && focused ? (
              <>
                <span className="handrail-status__name">{focused.name}</span>
                <span className="handrail-status__meta">
                  {footwearColorLabel(focused.color)} · {tagPrice(focused.priceCents)}
                </span>
              </>
            ) : (
              <span className="handrail-status__hint">
                Swipe the rack · click a piece to shop
              </span>
            )}
          </p>
          <div
            className="handrail-progress"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress * 100)}
            aria-label="Apparel rail scroll position"
          >
            <span
              className="handrail-progress__fill"
              style={{ width: `${Math.max(12, progress * 100)}%` }}
            />
          </div>
        </div>
        <div className="handrail-bar__right">
          <p className="handrail-tagline">
            Heavyweight cotton &amp; fleece. Cut oversized. Built to last.
          </p>
          <Link href="/apparel" className="handrail-shop">
            Shop the Collection →
          </Link>
        </div>
      </div>
    </div>
  );
}
