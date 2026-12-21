"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  SHOWROOM_APPAREL,
  showroomApparelHref,
  type ShowroomApparelItem,
} from "@/lib/showroom";
import { formatCentsAsCurrency } from "@/lib/money";
import {
  footwearColorLabel,
  footwearColorSwatch,
} from "@/lib/footwearColors";

type Props = {
  active: boolean;
};

const DEFAULT_FACING_ID = SHOWROOM_APPAREL[0]?.id ?? "";

/**
 * Boutique coat hanger — matte-black / brushed-metal.
 * Hook loops over the steel rail; neck + shoulders tuck into the collar.
 */
function CoatHanger() {
  return (
    <svg
      className="showroom-hanger__svg"
      viewBox="0 0 200 78"
      aria-hidden
      focusable="false"
    >
      <defs>
        <linearGradient id="hangerMetal" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#4a4a4a" />
          <stop offset="45%" stopColor="#1c1c1c" />
          <stop offset="100%" stopColor="#2e2e2e" />
        </linearGradient>
        <linearGradient id="hangerEdge" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#5a5a5a" />
          <stop offset="50%" stopColor="#222" />
          <stop offset="100%" stopColor="#555" />
        </linearGradient>
      </defs>

      {/* Open hook that wraps the rail (rod sits through the eye). */}
      <path
        d="M100 2.5
           C88.5 2.5 80 11.2 80 22.5
           C80 29.5 83.5 35.5 89 39
           L93.5 42"
        fill="none"
        stroke="url(#hangerMetal)"
        strokeWidth="3.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Highlight on hook */}
      <path
        d="M100 4.2
           C90.5 4.2 84 12 84 22
           C84 27.5 86.5 32.2 90.5 35"
        fill="none"
        stroke="#6e6e6e"
        strokeWidth="1.1"
        strokeLinecap="round"
        opacity="0.55"
      />
      {/* Hook tip knob */}
      <circle cx="100" cy="3.2" r="2.4" fill="#1a1a1a" />
      <circle cx="99.3" cy="2.5" r="0.9" fill="#6a6a6a" opacity="0.7" />

      {/* Neck into the collar */}
      <path
        d="M93.5 42 L100 52 L106.5 42"
        fill="none"
        stroke="url(#hangerMetal)"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Shoulder bar — mostly tucked under the garment shoulders */}
      <path
        d="M18 68
           C42 54 68 50 100 50
           C132 50 158 54 182 68"
        fill="none"
        stroke="url(#hangerEdge)"
        strokeWidth="4.2"
        strokeLinecap="round"
      />
      <path
        d="M26 69.5
           C48 58 72 55 100 55
           C128 55 152 58 174 69.5"
        fill="none"
        stroke="#4a4a4a"
        strokeWidth="1.5"
        strokeLinecap="round"
        opacity="0.45"
      />
    </svg>
  );
}

/**
 * Boutique apparel rail — full-width brushed bar that scrolls with the
 * hangers. Active garment is always flat (rotateY 0); others rest angled
 * on the rail. Shirt starts facing on load; scroll focus swaps who faces.
 */
export default function ApparelRack({ active }: Props) {
  const router = useRouter();
  const scrollRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const [facingId, setFacingId] = useState<string>(DEFAULT_FACING_ID);
  const [colorsById, setColorsById] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      SHOWROOM_APPAREL.map((item) => [item.id, item.colors[0] ?? "black"]),
    ),
  );

  const setItemRef = useCallback((id: string, node: HTMLDivElement | null) => {
    if (node) itemRefs.current.set(id, node);
    else itemRefs.current.delete(id);
  }, []);

  /** Pick the hanger closest to the scroll viewport center. */
  const syncFacingFromScroll = useCallback(() => {
    const root = scrollRef.current;
    if (!root || itemRefs.current.size === 0) return;

    const rootRect = root.getBoundingClientRect();
    const centerX = rootRect.left + rootRect.width / 2;
    let bestId = facingId || DEFAULT_FACING_ID;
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

    setFacingId((prev) => (prev === bestId ? prev : bestId));
  }, [facingId]);

  useEffect(() => {
    if (!active) return;
    const root = scrollRef.current;
    if (!root) return;

    // Shirt starts centered + flat.
    const first = itemRefs.current.get(DEFAULT_FACING_ID);
    if (first) {
      first.scrollIntoView({ inline: "center", block: "nearest", behavior: "auto" });
    }
    setFacingId(DEFAULT_FACING_ID);

    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(syncFacingFromScroll);
    };

    root.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    // One pass after layout.
    onScroll();

    return () => {
      cancelAnimationFrame(frame);
      root.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [active, syncFacingFromScroll]);

  useEffect(() => {
    if (!active) return;
    function onKey(e: KeyboardEvent) {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      e.preventDefault();
      const ids = SHOWROOM_APPAREL.map((item) => item.id);
      const idx = Math.max(0, ids.indexOf(facingId));
      const next =
        e.key === "ArrowRight"
          ? ids[Math.min(ids.length - 1, idx + 1)]
          : ids[Math.max(0, idx - 1)];
      if (!next) return;
      const node = itemRefs.current.get(next);
      node?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
      setFacingId(next);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, facingId]);

  function colorFor(item: ShowroomApparelItem) {
    return colorsById[item.id] ?? item.colors[0] ?? "black";
  }

  function onGarmentActivate(item: ShowroomApparelItem) {
    if (facingId === item.id) {
      router.push(showroomApparelHref(item, colorFor(item)));
      return;
    }
    const node = itemRefs.current.get(item.id);
    node?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
    setFacingId(item.id);
  }

  if (!active) return null;

  return (
    <div className="showroom-rack">
      <div className="showroom-rack-scroll" ref={scrollRef}>
        <div className="showroom-rack-track">
          <div className="showroom-rod" aria-hidden />
          <div className="showroom-hangers" role="list" aria-label="Apparel rack">
            {SHOWROOM_APPAREL.map((item) => {
              const color = colorFor(item);
              const facing = facingId === item.id;
              return (
                <div
                  key={item.id}
                  ref={(node) => setItemRef(item.id, node)}
                  role="listitem"
                  className={`showroom-hanger${
                    facing ? " showroom-hanger--facing" : " showroom-hanger--angled"
                  }`}
                  data-garment={item.id}
                >
                  <button
                    type="button"
                    className="showroom-hanger__hit"
                    onClick={() => onGarmentActivate(item)}
                    aria-label={
                      facing
                        ? `View ${item.name} product page`
                        : `Focus ${item.name}`
                    }
                    aria-pressed={facing}
                  >
                    {/* Hook + garment rotate as one rigid unit around the rail. */}
                    <span className="showroom-hanger__visual">
                      <span className="showroom-hanger__hook" aria-hidden>
                        <CoatHanger />
                      </span>
                      <span
                        className={`showroom-hanger__img relative block${
                          color === "white" || color === "grey" || color === "gray"
                            ? " showroom-hanger__img--light"
                            : ""
                        }`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          key={`${item.id}-${color}`}
                          src={item.imageForColor(color)}
                          alt={`${item.alt} — ${footwearColorLabel(color)}`}
                          className="absolute inset-0 h-full w-full object-contain object-top"
                          draggable={false}
                        />
                      </span>
                    </span>
                    <span className="showroom-hanger__meta">
                      <span className="showroom-hanger__name">{item.name}</span>
                    </span>
                  </button>

                  {facing ? (
                    <>
                      <div
                        className="showroom-inline-swatches showroom-inline-swatches--visible showroom-inline-swatches--apparel"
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
                                setColorsById((prev) => ({
                                  ...prev,
                                  [item.id]: c,
                                }));
                              }}
                            >
                              <span
                                className="showroom-inline-swatch__dot"
                                style={{
                                  backgroundColor: footwearColorSwatch(c),
                                }}
                                aria-hidden
                              />
                            </button>
                          );
                        })}
                      </div>
                      <div className="showroom-hanger__meta showroom-hanger__meta--details">
                        <span className="showroom-hanger__price">
                          {formatCentsAsCurrency(item.priceCents)}
                        </span>
                        <span className="showroom-hanger__cue">View product</span>
                      </div>
                    </>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
