"use client";

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type WheelEvent as ReactWheelEvent,
} from "react";
import Link from "next/link";
import {
  HAND_RAIL_SIZES,
  SHOWROOM_APPAREL_RAIL,
  showroomApparelRailById,
  showroomApparelRailIndex,
  showroomApparelRailSibling,
  type ShowroomApparelRailPiece,
} from "@/lib/showroom";
import {
  apparelPriceCentsForSelection,
  getApparelItem,
} from "@/lib/apparel";
import { formatCentsAsCurrency } from "@/lib/money";
import {
  footwearColorLabel,
  footwearColorSwatch,
} from "@/lib/footwearColors";
import { addShowroomLineToCart } from "@/lib/showroomCart";

type Props = {
  active: boolean;
};

const PROFILE_ROTATE = 72;
const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

/** Gentle catenary dip — t in [0,1] → px offset from the rail apex. */
function railDipPx(t: number, amplitude = 42) {
  const x = (t - 0.5) * 2.4;
  const cosh = (v: number) => (Math.exp(v) + Math.exp(-v)) / 2;
  return (cosh(x) - 1) * (amplitude / (cosh(1.2) - 1));
}

function tagPrice(cents: number) {
  return formatCentsAsCurrency(cents).replace(/\.00$/, "");
}

function WoodenHanger({ uid }: { uid: string }) {
  return (
    <svg
      className="handrail-hanger-svg"
      viewBox="0 0 120 36"
      aria-hidden
      focusable="false"
    >
      <defs>
        <linearGradient id={`${uid}-wood`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e8d5b5" />
          <stop offset="45%" stopColor="#c4a574" />
          <stop offset="100%" stopColor="#9a7a4a" />
        </linearGradient>
        <linearGradient id={`${uid}-wood-hi`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#fff" stopOpacity="0.35" />
          <stop offset="50%" stopColor="#fff" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#fff" stopOpacity="0.3" />
        </linearGradient>
      </defs>
      {/* Slim wooden neck into the collar */}
      <path
        d="M56 2 L60 14 L64 2"
        fill="none"
        stroke={`url(#${uid}-wood)`}
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M57.2 3.5 L60 12 L62.8 3.5"
        fill="none"
        stroke={`url(#${uid}-wood-hi)`}
        strokeWidth="1"
        strokeLinecap="round"
        opacity="0.7"
      />
      {/* Shoulder tips tucked under the garment */}
      <path
        d="M18 28 C36 16 48 14 60 14 C72 14 84 16 102 28"
        fill="none"
        stroke={`url(#${uid}-wood)`}
        strokeWidth="3.6"
        strokeLinecap="round"
      />
      <path
        d="M24 28.5 C40 18 50 16.5 60 16.5 C70 16.5 80 18 96 28.5"
        fill="none"
        stroke={`url(#${uid}-wood-hi)`}
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.55"
      />
    </svg>
  );
}

function CurvedRail({ width }: { width: number }) {
  const uid = useId().replace(/:/g, "");
  const w = Math.max(width, 800);
  const h = 72;
  // Smooth catenary-like cubic spanning the track
  const d = `M 0 18 C ${w * 0.22} 18 ${w * 0.28} 58 ${w * 0.5} 58 C ${w * 0.72} 58 ${w * 0.78} 18 ${w} 18`;

  return (
    <svg
      className="handrail-curve"
      viewBox={`0 0 ${w} ${h}`}
      width={w}
      height={h}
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
        <filter id={`${uid}-soft`} x="-2%" y="-40%" width="104%" height="180%">
          <feDropShadow
            dx="0"
            dy="4"
            stdDeviation="3.5"
            floodColor="#000"
            floodOpacity="0.18"
          />
        </filter>
      </defs>
      <path
        d={d}
        fill="none"
        stroke={`url(#${uid}-metal)`}
        strokeWidth="3.2"
        strokeLinecap="round"
        filter={`url(#${uid}-soft)`}
      />
      <path
        d={d}
        fill="none"
        stroke="rgba(255,255,255,0.55)"
        strokeWidth="1"
        strokeLinecap="round"
        transform="translate(0 -1.1)"
        opacity="0.85"
      />
    </svg>
  );
}

type InspectState = {
  pieceId: string;
  size: string;
  face: "front" | "back";
};

export default function ApparelRack({ active }: Props) {
  const hangerUid = useId().replace(/:/g, "");
  const scrollRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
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
  const [inspect, setInspect] = useState<InspectState | null>(null);
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);

  const pieces = SHOWROOM_APPAREL_RAIL;
  const focused = useMemo(
    () => showroomApparelRailById(hoverId ?? focusId) ?? pieces[0] ?? null,
    [hoverId, focusId, pieces],
  );

  const inspectPiece = inspect
    ? showroomApparelRailById(inspect.pieceId)
    : null;
  const inspectIndex = inspect
    ? showroomApparelRailIndex(inspect.pieceId)
    : -1;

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

  // One-shot center on mount / when the section becomes active.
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
      if (track) setTrackWidth(Math.max(track.scrollWidth, root.clientWidth));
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

  useEffect(() => {
    if (!inspect) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setInspect(null);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [inspect]);

  const scrollByDir = useCallback((dir: -1 | 1) => {
    const root = scrollRef.current;
    if (!root) return;
    root.scrollBy({ left: dir * Math.min(320, root.clientWidth * 0.55), behavior: "smooth" });
  }, []);

  useEffect(() => {
    if (!active || inspect) return;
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
  }, [active, inspect, scrollByDir]);

  const onWheel = useCallback((e: ReactWheelEvent<HTMLDivElement>) => {
    const root = scrollRef.current;
    if (!root) return;
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && Math.abs(e.deltaY) > 2) {
      root.scrollLeft += e.deltaY;
    }
  }, []);

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    // Leave arrow / shop controls alone — drag starts on the rail canvas & garments.
    const target = e.target as HTMLElement | null;
    if (target?.closest(".handrail-nav, .handrail-shop, .handrail-inspect")) return;
    const root = scrollRef.current;
    if (!root) return;
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startScroll: root.scrollLeft,
      moved: false,
    };
    // Do NOT capture yet — capturing on pointerdown steals the garment click.
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    const root = scrollRef.current;
    if (!drag || !root || drag.pointerId !== e.pointerId) return;
    const dx = e.clientX - drag.startX;
    // Only capture after a real drag — otherwise clicks never reach garments.
    if (!drag.moved && Math.abs(dx) > 6) {
      drag.moved = true;
      try {
        root.setPointerCapture(e.pointerId);
      } catch {
        // Older browsers may reject capture mid-gesture; scroll still works.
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

  function openInspect(piece: ShowroomApparelRailPiece) {
    if (suppressClickRef.current || dragRef.current?.moved) return;
    setAdded(false);
    setInspect({
      pieceId: piece.id,
      size: piece.sizes.includes("M") ? "M" : piece.sizes[0] ?? "M",
      face: "front",
    });
  }

  function setInspectColor(color: string) {
    if (!inspectPiece) return;
    const next = showroomApparelRailSibling(inspectPiece, color);
    setInspect((prev) =>
      prev
        ? {
            ...prev,
            pieceId: next.id,
            face: "front",
          }
        : prev,
    );
    setAdded(false);
  }

  async function addToCart() {
    if (!inspectPiece || !inspect || adding) return;
    setAdding(true);
    try {
      const catalog = getApparelItem(inspectPiece.productSlug);
      const priceCents = catalog
        ? apparelPriceCentsForSelection(catalog, {
            size: inspect.size,
            color: inspectPiece.color,
          })
        : inspectPiece.priceCents;
      const result = await addShowroomLineToCart({
        productSlug: inspectPiece.productSlug,
        productName: inspectPiece.name,
        color: inspectPiece.color,
        size: inspect.size,
        image: inspectPiece.frontImage,
        priceCents,
      });
      if (result.ok) setAdded(true);
    } finally {
      setAdding(false);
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
          <span>Voronyz Apparel</span>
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
            <div className="handrail-rail-wrap" aria-hidden>
              <CurvedRail width={trackWidth} />
            </div>

            <div className="handrail-pieces" role="list" aria-label="Voronyz apparel rail">
              {pieces.map((piece, index) => {
                const t = pieces.length <= 1 ? 0.5 : index / (pieces.length - 1);
                const dip = railDipPx(t);
                const isActive = activeId === piece.id;
                const dist = Math.abs(index - activeIndex);
                const spread =
                  hoverId && dist === 1 ? 18 : hoverId && dist === 0 ? 8 : 0;
                const rotateY = isActive ? 0 : PROFILE_ROTATE * (index < activeIndex ? -1 : 1);
                const scale = isActive ? 1 : 0.92;
                const light =
                  piece.color === "white" ||
                  piece.color === "grey" ||
                  piece.color === "gray";

                return (
                  <div
                    key={piece.id}
                    ref={(node) => setItemRef(piece.id, node)}
                    role="listitem"
                    className={`handrail-piece${isActive ? " handrail-piece--active" : ""}`}
                    style={{
                      ["--handrail-dip" as string]: `${dip}px`,
                      ["--handrail-spread" as string]: `${spread}px`,
                      marginLeft: index === 0 ? undefined : undefined,
                    }}
                    onMouseEnter={() => setHoverId(piece.id)}
                    onMouseLeave={() => setHoverId(null)}
                    onFocus={() => setHoverId(piece.id)}
                    onBlur={() => setHoverId(null)}
                  >
                    <button
                      type="button"
                      className="handrail-piece__hit"
                      onClick={() => openInspect(piece)}
                      aria-label={`${piece.name} ${footwearColorLabel(piece.color)}, ${tagPrice(piece.priceCents)}. Click to look closer.`}
                    >
                      <span
                        className="handrail-piece__visual"
                        style={{
                          transform: `translateX(${index < activeIndex ? -spread : spread}px) perspective(1400px) rotateY(${rotateY}deg) scale(${scale})`,
                          transition: `transform 0.65s ${EASE}, filter 0.45s ease`,
                        }}
                      >
                        <span className="handrail-wire" aria-hidden />
                        <span className="handrail-hanger" aria-hidden>
                          <WoodenHanger uid={`${hangerUid}-${index}`} />
                        </span>
                        <span
                          className={`handrail-price-tag${isActive ? " handrail-price-tag--active" : ""}`}
                        >
                          {tagPrice(piece.priceCents)}
                        </span>
                        <span
                          className={`handrail-garment${light ? " handrail-garment--light" : ""}`}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={piece.frontImage}
                            alt=""
                            draggable={false}
                          />
                        </span>
                      </span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <footer className="handrail-bar">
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
                Hover a piece · click to look closer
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
      </footer>

      {inspect && inspectPiece ? (
        <div
          className="handrail-inspect"
          role="dialog"
          aria-modal="true"
          aria-label={`${inspectPiece.name} details`}
        >
          <button
            type="button"
            className="handrail-inspect__backdrop"
            aria-label="Close product detail"
            onClick={() => setInspect(null)}
          />
          <div className="handrail-inspect__panel">
            <button
              type="button"
              className="handrail-inspect__close"
              onClick={() => setInspect(null)}
            >
              Close ×
            </button>

            <div className="handrail-inspect__grid">
              <div className="handrail-inspect__visual">
                <div
                  className={`handrail-flip${inspect.face === "back" ? " handrail-flip--back" : ""}`}
                >
                  <div className="handrail-flip__face handrail-flip__face--front">
                    <span className="handrail-inspect-wire" aria-hidden />
                    <span className="handrail-inspect-hanger" aria-hidden>
                      <WoodenHanger uid={`${hangerUid}-inspect-f`} />
                    </span>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={inspectPiece.frontImage}
                      alt={`${inspectPiece.alt} — front`}
                      className={
                        inspectPiece.color === "white" ||
                        inspectPiece.color === "grey"
                          ? "handrail-inspect-img handrail-inspect-img--light"
                          : "handrail-inspect-img"
                      }
                    />
                  </div>
                  <div className="handrail-flip__face handrail-flip__face--back">
                    <span className="handrail-inspect-wire" aria-hidden />
                    <span className="handrail-inspect-hanger" aria-hidden>
                      <WoodenHanger uid={`${hangerUid}-inspect-b`} />
                    </span>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={inspectPiece.backImage}
                      alt={`${inspectPiece.alt} — back with VORONYZ print`}
                      className="handrail-inspect-img handrail-inspect-img--back"
                    />
                  </div>
                </div>

                <div className="handrail-face-tabs" role="tablist" aria-label="Garment view">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={inspect.face === "front"}
                    className={
                      inspect.face === "front"
                        ? "handrail-face-tab handrail-face-tab--active"
                        : "handrail-face-tab"
                    }
                    onClick={() =>
                      setInspect((prev) => (prev ? { ...prev, face: "front" } : prev))
                    }
                  >
                    Front
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={inspect.face === "back"}
                    className={
                      inspect.face === "back"
                        ? "handrail-face-tab handrail-face-tab--active"
                        : "handrail-face-tab"
                    }
                    onClick={() =>
                      setInspect((prev) => (prev ? { ...prev, face: "back" } : prev))
                    }
                  >
                    Back
                  </button>
                </div>
              </div>

              <div className="handrail-inspect__details">
                <p className="handrail-inspect__count">
                  {String(inspectIndex + 1).padStart(2, "0")} /{" "}
                  {String(pieces.length).padStart(2, "0")}
                </p>
                <h2 className="handrail-inspect__title">{inspectPiece.name}</h2>
                <p className="handrail-inspect__price">
                  {tagPrice(
                    (() => {
                      const catalog = getApparelItem(inspectPiece.productSlug);
                      return catalog
                        ? apparelPriceCentsForSelection(catalog, {
                            size: inspect.size,
                            color: inspectPiece.color,
                          })
                        : inspectPiece.priceCents;
                    })(),
                  )}
                </p>

                <div className="handrail-field">
                  <span className="handrail-field__label">Color</span>
                  <div className="handrail-swatches" role="group" aria-label="Color">
                    {inspectPiece.colors.map((color) => {
                      const selected = color === inspectPiece.color;
                      return (
                        <button
                          key={color}
                          type="button"
                          className={`handrail-swatch${selected ? " handrail-swatch--active" : ""}`}
                          aria-label={footwearColorLabel(color)}
                          aria-pressed={selected}
                          onClick={() => setInspectColor(color)}
                        >
                          <span
                            className="handrail-swatch__dot"
                            style={{ backgroundColor: footwearColorSwatch(color) }}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="handrail-field">
                  <span className="handrail-field__label">Size</span>
                  <div className="handrail-sizes" role="group" aria-label="Size">
                    {(inspectPiece.sizes.length
                      ? inspectPiece.sizes
                      : HAND_RAIL_SIZES
                    ).map((size) => {
                      const selected = inspect.size === size;
                      return (
                        <button
                          key={size}
                          type="button"
                          className={`handrail-size${selected ? " handrail-size--active" : ""}`}
                          aria-pressed={selected}
                          onClick={() => {
                            setInspect((prev) =>
                              prev ? { ...prev, size } : prev,
                            );
                            setAdded(false);
                          }}
                        >
                          {size}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {added ? (
                  <Link href="/cart" className="handrail-add handrail-add--done">
                    Added · View bag
                  </Link>
                ) : (
                  <button
                    type="button"
                    className="handrail-add"
                    disabled={adding}
                    onClick={addToCart}
                  >
                    {adding ? "Adding…" : "Add to cart"}
                  </button>
                )}

                <p className="handrail-inspect__whisper">{inspectPiece.name}</p>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
