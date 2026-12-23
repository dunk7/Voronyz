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
import CarouselChevron from "@/components/icons/CarouselChevron";

type Props = {
  active: boolean;
};

/** Coverflow geometry — GPU-only, no hangers / rail / clips. */
const RACK_ANGLE = 48;
const CENTER_SCALE = 1.22;
const SIDE_SCALE = 0.88;
const CENTER_Z = 40;
const SIDE_Z = -56;
/** Lerp factor per frame (~smooth on 60fps without overshoot). */
const LERP = 0.22;

function tagPrice(cents: number) {
  return formatCentsAsCurrency(cents).replace(/\.00$/, "");
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function styleFromOffset(offset: number) {
  const t = clamp(Math.abs(offset), 0, 1.25);
  const blend = clamp(t, 0, 1);
  const side = offset < -0.02 ? -1 : offset > 0.02 ? 1 : 0;
  const rotateY = side === 0 ? 0 : -side * RACK_ANGLE * blend;
  const scale = CENTER_SCALE - (CENTER_SCALE - SIDE_SCALE) * blend;
  const translateZ = CENTER_Z - (CENTER_Z - SIDE_Z) * blend;
  const opacity = 1 - Math.max(0, t - 1) * 0.18;
  // Deterministic zIndex with wide gaps — no Safari preserve-3d z-fighting.
  const zIndex = Math.round(100 - Math.abs(offset) * 12);
  return { rotateY, scale, translateZ, opacity, zIndex };
}

type PieceMotion = {
  rotateY: number;
  scale: number;
  translateZ: number;
  opacity: number;
  zIndex: number;
};

export default function ApparelRack({ active }: Props) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const visualRefs = useRef<Map<string, HTMLSpanElement>>(new Map());
  const motionRef = useRef<Map<string, PieceMotion>>(new Map());
  const targetRef = useRef<Map<string, PieceMotion>>(new Map());
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startScroll: number;
    moved: boolean;
  } | null>(null);
  const suppressClickRef = useRef(false);
  const rafRef = useRef(0);
  const loopingRef = useRef(false);
  const focusIdRef = useRef(
    SHOWROOM_APPAREL_RAIL[Math.min(1, SHOWROOM_APPAREL_RAIL.length - 1)]?.id ??
      "",
  );
  const captionTimerRef = useRef(0);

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

  const applyMotion = useCallback((id: string, m: PieceMotion) => {
    const visual = visualRefs.current.get(id);
    const node = itemRefs.current.get(id);
    if (visual) {
      visual.style.transform = `translate3d(0,0,${m.translateZ}px) rotateY(${m.rotateY}deg) scale(${m.scale})`;
      visual.style.opacity = String(m.opacity);
    }
    if (node) {
      node.style.zIndex = String(m.zIndex);
    }
  }, []);

  /** Sample scroll → write targets only (no React). */
  const sampleTargets = useCallback(() => {
    const root = scrollRef.current;
    if (!root) return "";

    const rootRect = root.getBoundingClientRect();
    const centerX = rootRect.left + rootRect.width / 2;
    let bestId = "";
    let bestDist = Number.POSITIVE_INFINITY;
    const slot = Math.max(root.clientWidth * 0.22, 110);

    for (const [id, node] of itemRefs.current) {
      const rect = node.getBoundingClientRect();
      const mid = rect.left + rect.width / 2;
      const dist = Math.abs(mid - centerX);
      const offset = (mid - centerX) / slot;
      const style = styleFromOffset(offset);
      targetRef.current.set(id, style);
      if (!motionRef.current.has(id)) {
        motionRef.current.set(id, { ...style });
        applyMotion(id, style);
      }
      if (dist < bestDist) {
        bestDist = dist;
        bestId = id;
      }
    }
    return bestId;
  }, [applyMotion]);

  /** Continuous rAF loop: lerp motion → DOM. Caption state is debounced. */
  const tick = useCallback(() => {
    loopingRef.current = true;
    const bestId = sampleTargets();

    let moving = false;
    for (const [id, target] of targetRef.current) {
      const cur = motionRef.current.get(id) ?? { ...target };
      const next: PieceMotion = {
        rotateY: lerp(cur.rotateY, target.rotateY, LERP),
        scale: lerp(cur.scale, target.scale, LERP),
        translateZ: lerp(cur.translateZ, target.translateZ, LERP),
        opacity: lerp(cur.opacity, target.opacity, LERP),
        zIndex: target.zIndex,
      };
      if (
        Math.abs(next.rotateY - target.rotateY) > 0.05 ||
        Math.abs(next.scale - target.scale) > 0.002 ||
        Math.abs(next.translateZ - target.translateZ) > 0.15 ||
        Math.abs(next.opacity - target.opacity) > 0.005
      ) {
        moving = true;
      } else {
        next.rotateY = target.rotateY;
        next.scale = target.scale;
        next.translateZ = target.translateZ;
        next.opacity = target.opacity;
      }
      motionRef.current.set(id, next);
      applyMotion(id, next);
    }

    if (bestId && bestId !== focusIdRef.current) {
      focusIdRef.current = bestId;
      // Debounce React caption update — never on every scroll frame.
      if (captionTimerRef.current) window.clearTimeout(captionTimerRef.current);
      captionTimerRef.current = window.setTimeout(() => {
        setFocusId(bestId);
      }, 90);
    }

    if (moving || dragRef.current) {
      rafRef.current = requestAnimationFrame(tick);
    } else {
      loopingRef.current = false;
      rafRef.current = 0;
    }
  }, [applyMotion, sampleTargets]);

  const kickLoop = useCallback(() => {
    if (loopingRef.current) return;
    rafRef.current = requestAnimationFrame(tick);
  }, [tick]);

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
      sampleTargets();
      for (const [pid, target] of targetRef.current) {
        motionRef.current.set(pid, { ...target });
        applyMotion(pid, target);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional mount/active centering only
  }, [active]);

  useEffect(() => {
    if (!active) return;
    const root = scrollRef.current;
    if (!root) return;

    const onScroll = () => kickLoop();
    const onResize = () => {
      sampleTargets();
      kickLoop();
    };
    sampleTargets();
    kickLoop();
    root.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      loopingRef.current = false;
      if (captionTimerRef.current) window.clearTimeout(captionTimerRef.current);
      root.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
    };
  }, [active, kickLoop, sampleTargets]);

  const scrollToId = useCallback((id: string, behavior: ScrollBehavior = "smooth") => {
    const node = itemRefs.current.get(id);
    node?.scrollIntoView({ inline: "center", block: "nearest", behavior });
    kickLoop();
  }, [kickLoop]);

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

  const onWheel = useCallback(
    (e: ReactWheelEvent<HTMLDivElement>) => {
      const root = scrollRef.current;
      if (!root) return;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      if (Math.abs(e.deltaY) > 2) {
        e.preventDefault();
        root.scrollLeft += e.deltaY;
        kickLoop();
      }
    },
    [kickLoop],
  );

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
    kickLoop();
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
    kickLoop();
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

      <div className="thrifting-stage" data-apparel-white-stage="">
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
            <div
              className="thrifting-pieces"
              role="list"
              aria-label="Apparel collection"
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

                return (
                  <div
                    key={piece.id}
                    ref={(node) => setItemRef(piece.id, node)}
                    role="listitem"
                    className={[
                      "thrifting-piece",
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
                    >
                      <span
                        className="thrifting-piece__visual"
                        ref={(node) => setVisualRef(piece.id, node)}
                      >
                        <span
                          className={`thrifting-garment${light ? " thrifting-garment--light" : ""}`}
                        >
                          <span className="thrifting-wall-shadow" aria-hidden />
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
