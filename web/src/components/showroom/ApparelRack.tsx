"use client";

import {
  useCallback,
  useEffect,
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

/** Reference coverflow: ~55° inward rack angle, ~1.3× center scale. */
const RACK_ANGLE = 56;
const CENTER_SCALE = 1.3;
const SIDE_SCALE = 0.86;
const CENTER_Z = 56;
const SIDE_Z = -72;
const EASE = "cubic-bezier(0.45, 0.05, 0.55, 0.95)";

function tagPrice(cents: number) {
  return formatCentsAsCurrency(cents).replace(/\.00$/, "");
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

/**
 * Razor-thin charcoal hook — intentional minimal suspension,
 * never the bulky fake hanger body the user rejected.
 */
function MinimalHook() {
  return (
    <svg
      className="thrifting-hook"
      viewBox="0 0 24 36"
      width="16"
      height="24"
      aria-hidden
      focusable="false"
    >
      <path
        d="M12 2.5c-3.2 0-5.8 2.4-5.8 5.4 0 2.2 1.2 4.1 3.1 5.1L9.5 28.5c0 1.4 1.1 2.5 2.5 2.5s2.5-1.1 2.5-2.5L14.7 13c1.9-1 3.1-2.9 3.1-5.1 0-3-2.6-5.4-5.8-5.4z"
        fill="none"
        stroke="#2a2a2a"
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function styleFromOffset(offset: number) {
  const t = clamp(Math.abs(offset), 0, 1.25);
  const blend = clamp(t, 0, 1);
  const side = offset < -0.02 ? -1 : offset > 0.02 ? 1 : 0;
  // Left items face center with +rotateY; right with −rotateY.
  const rotateY = side === 0 ? 0 : -side * RACK_ANGLE * blend;
  const scale = CENTER_SCALE - (CENTER_SCALE - SIDE_SCALE) * blend;
  const translateZ = CENTER_Z - (CENTER_Z - SIDE_Z) * blend;
  const opacity = 1 - Math.max(0, t - 1) * 0.22;
  const zIndex = Math.round(40 - Math.abs(offset) * 10);
  return { rotateY, scale, translateZ, opacity, zIndex };
}

export default function ApparelRack({ active }: Props) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const visualRefs = useRef<Map<string, HTMLSpanElement>>(new Map());
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startScroll: number;
    moved: boolean;
  } | null>(null);
  const suppressClickRef = useRef(false);
  const rafRef = useRef(0);
  const focusIdRef = useRef(
    SHOWROOM_APPAREL_RAIL[Math.min(1, SHOWROOM_APPAREL_RAIL.length - 1)]?.id ??
      "",
  );

  const [focusId, setFocusId] = useState<string>(
    SHOWROOM_APPAREL_RAIL[Math.min(1, SHOWROOM_APPAREL_RAIL.length - 1)]?.id ??
      SHOWROOM_APPAREL_RAIL[0]?.id ??
      "",
  );

  const pieces = SHOWROOM_APPAREL_RAIL;
  const focused = showroomApparelRailById(focusId) ?? pieces[0] ?? null;

  const setItemRef = useCallback((id: string, node: HTMLDivElement | null) => {
    if (node) itemRefs.current.set(id, node);
    else itemRefs.current.delete(id);
  }, []);

  const setVisualRef = useCallback((id: string, node: HTMLSpanElement | null) => {
    if (node) visualRefs.current.set(id, node);
    else visualRefs.current.delete(id);
  }, []);

  /** GPU transforms via direct DOM writes — zero React re-renders per scroll tick. */
  const syncFromScroll = useCallback(() => {
    const root = scrollRef.current;
    if (!root) return;

    const rootRect = root.getBoundingClientRect();
    const centerX = rootRect.left + rootRect.width / 2;
    let bestId = "";
    let bestDist = Number.POSITIVE_INFINITY;
    const slot = Math.max(root.clientWidth * 0.2, 120);

    for (const [id, node] of itemRefs.current) {
      const rect = node.getBoundingClientRect();
      const mid = rect.left + rect.width / 2;
      const dist = Math.abs(mid - centerX);
      const offset = (mid - centerX) / slot;
      const style = styleFromOffset(offset);
      const visual = visualRefs.current.get(id);
      if (visual) {
        // Classic coverflow order: rotateY then translateZ, scale last.
        visual.style.transform = `rotateY(${style.rotateY}deg) translateZ(${style.translateZ}px) scale(${style.scale})`;
        visual.style.opacity = String(style.opacity);
      }
      node.style.zIndex = String(style.zIndex);
      if (dist < bestDist) {
        bestDist = dist;
        bestId = id;
      }
    }

    for (const [id, node] of itemRefs.current) {
      node.classList.toggle("thrifting-piece--active", id === bestId);
    }

    if (bestId && bestId !== focusIdRef.current) {
      focusIdRef.current = bestId;
      setFocusId(bestId);
    }
  }, []);

  const scheduleSync = useCallback(() => {
    if (rafRef.current) return;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = 0;
      syncFromScroll();
    });
  }, [syncFromScroll]);

  useEffect(() => {
    if (!active) return;
    const id = pieces[Math.min(1, pieces.length - 1)]?.id;
    if (!id) return;
    requestAnimationFrame(() => {
      const node = itemRefs.current.get(id);
      node?.scrollIntoView({
        inline: "center",
        block: "nearest",
        behavior: "auto",
      });
      focusIdRef.current = id;
      setFocusId(id);
      syncFromScroll();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional mount/active centering only
  }, [active]);

  useEffect(() => {
    if (!active) return;
    const root = scrollRef.current;
    if (!root) return;

    const onResize = () => syncFromScroll();
    syncFromScroll();
    root.addEventListener("scroll", scheduleSync, { passive: true });
    window.addEventListener("resize", onResize);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      root.removeEventListener("scroll", scheduleSync);
      window.removeEventListener("resize", onResize);
    };
  }, [active, scheduleSync, syncFromScroll]);

  const scrollToId = useCallback((id: string, behavior: ScrollBehavior = "smooth") => {
    const node = itemRefs.current.get(id);
    node?.scrollIntoView({ inline: "center", block: "nearest", behavior });
  }, []);

  const scrollByDir = useCallback(
    (dir: -1 | 1) => {
      const ids = pieces.map((p) => p.id);
      const current = Math.max(0, ids.indexOf(focusIdRef.current));
      const nextIndex = Math.max(0, Math.min(ids.length - 1, current + dir));
      scrollToId(ids[nextIndex]!);
    },
    [pieces, scrollToId],
  );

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
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    if (Math.abs(e.deltaY) > 2) {
      e.preventDefault();
      root.scrollLeft += e.deltaY;
    }
  }, []);

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest(".thrifting-nav, .thrifting-cta, .thrifting-shop")) return;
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
      const id = focusIdRef.current;
      if (id) scrollToId(id, "smooth");
    }
    dragRef.current = null;
  };

  function onPieceClick(e: ReactMouseEvent<HTMLAnchorElement>, id: string) {
    if (suppressClickRef.current || dragRef.current?.moved) {
      e.preventDefault();
      return;
    }
    if (id !== focusIdRef.current) {
      e.preventDefault();
      scrollToId(id, "smooth");
    }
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

      <div className="thrifting-stage">
        <button
          type="button"
          className="thrifting-nav thrifting-nav--prev"
          aria-label="Previous apparel"
          onClick={() => scrollByDir(-1)}
        >
          ‹
        </button>
        <button
          type="button"
          className="thrifting-nav thrifting-nav--next"
          aria-label="Next apparel"
          onClick={() => scrollByDir(1)}
        >
          ›
        </button>

        <div
          className="thrifting-scroll"
          ref={scrollRef}
          onWheel={onWheel}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          <div className="thrifting-track">
            {/* Thin metal bar — CSS only, never expands scrollWidth. */}
            <div className="thrifting-rail" aria-hidden />

            <div
              className="thrifting-pieces"
              role="list"
              aria-label="Apparel thrifting rack"
            >
              {pieces.map((piece) => {
                const light =
                  piece.color === "white" ||
                  piece.color === "grey" ||
                  piece.color === "gray";
                const href = showroomApparelHref(piece);
                const hoodie =
                  piece.productSlug.includes("hoodie") ||
                  /hoodie|sweater|fleece/i.test(piece.name);
                const isActive = focusId === piece.id;

                return (
                  <div
                    key={piece.id}
                    ref={(node) => setItemRef(piece.id, node)}
                    role="listitem"
                    className={[
                      "thrifting-piece",
                      isActive ? "thrifting-piece--active" : "",
                      hoodie ? "thrifting-piece--hoodie" : "thrifting-piece--tee",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                  >
                    <Link
                      href={href}
                      className="thrifting-piece__hit"
                      onClick={(e) => onPieceClick(e, piece.id)}
                      aria-label={`Shop ${piece.name} ${footwearColorLabel(piece.color)}, ${tagPrice(piece.priceCents)}`}
                      aria-current={isActive ? "true" : undefined}
                    >
                      <span
                        className="thrifting-piece__visual"
                        ref={(node) => setVisualRef(piece.id, node)}
                        style={{
                          transition: `transform 0.55s ${EASE}, opacity 0.4s ease`,
                        }}
                      >
                        <span className="thrifting-hook-wrap" aria-hidden>
                          <MinimalHook />
                        </span>
                        <span
                          className={`thrifting-garment${light ? " thrifting-garment--light" : ""}`}
                        >
                          <span className="thrifting-wall-shadow" aria-hidden />
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={piece.frontImage}
                            alt=""
                            draggable={false}
                            loading="eager"
                            decoding="async"
                            fetchPriority={isActive ? "high" : "auto"}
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
  );
}
