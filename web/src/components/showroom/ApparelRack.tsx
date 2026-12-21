"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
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
 * Brushed-chrome hook — the only hanger piece that sits in front of the
 * garment. Loops over the steel rail; stem drops into the collar opening.
 */
function HangerHook({ gradId }: { gradId: string }) {
  return (
    <svg
      className="showroom-hanger__hook-svg"
      viewBox="0 0 64 56"
      aria-hidden
      focusable="false"
    >
      <defs>
        <linearGradient id={`${gradId}-chrome`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f2f0ea" />
          <stop offset="28%" stopColor="#c8c5bd" />
          <stop offset="55%" stopColor="#8a8780" />
          <stop offset="78%" stopColor="#d4d1ca" />
          <stop offset="100%" stopColor="#6e6b65" />
        </linearGradient>
        <linearGradient id={`${gradId}-chrome-hi`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.7" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/*
        Open eye wrapping the rail. Tip rests on top of the bar;
        the curve drops under the bar so the rod seats in the eye.
        Rail center ≈ y 12–14 in this viewBox when CSS top is tuned.
      */}
      <path
        d="M32 2.4
           C21.6 2.4 14.2 9.8 14.2 20
           C14.2 27.4 18.2 33.6 24.8 36.8
           L29.2 40"
        fill="none"
        stroke={`url(#${gradId}-chrome)`}
        strokeWidth="3.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M32 4.2
           C23.4 4.2 18 11 18 19.4
           C18 25.2 21 30.2 26 33.2"
        fill="none"
        stroke={`url(#${gradId}-chrome-hi)`}
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.9"
      />
      {/* Tip knob resting on the rail crown */}
      <circle cx="32" cy="2.6" r="2.35" fill="#2a2926" />
      <circle cx="31.3" cy="1.95" r="0.95" fill="#eceae4" opacity="0.8" />

      {/* Short stem into the collar — stops before wooden shoulders. */}
      <path
        d="M29.2 40 L32 51"
        fill="none"
        stroke={`url(#${gradId}-chrome)`}
        strokeWidth="2.85"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Matte charcoal contoured shoulders — rendered BEHIND the garment so the
 * collar / hood sit in front. Rotates with the garment as one rigid unit.
 */
function HangerShoulders({ gradId }: { gradId: string }) {
  return (
    <svg
      className="showroom-hanger__body-svg"
      viewBox="0 0 220 56"
      aria-hidden
      focusable="false"
    >
      <defs>
        <linearGradient id={`${gradId}-wood`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#3a3a3a" />
          <stop offset="42%" stopColor="#1c1c1c" />
          <stop offset="100%" stopColor="#0e0e0e" />
        </linearGradient>
        <linearGradient id={`${gradId}-wood-edge`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#4a4a4a" />
          <stop offset="50%" stopColor="#181818" />
          <stop offset="100%" stopColor="#4a4a4a" />
        </linearGradient>
      </defs>

      {/* Contoured wooden body — follows garment shoulder slope. */}
      <path
        d="M18 42
           C48 22 78 14 110 14
           C142 14 172 22 202 42
           C188 46 162 50 110 50
           C58 50 32 46 18 42 Z"
        fill={`url(#${gradId}-wood)`}
      />
      <path
        d="M26 40
           C52 24 78 18 110 18
           C142 18 168 24 194 40"
        fill="none"
        stroke={`url(#${gradId}-wood-edge)`}
        strokeWidth="1.4"
        strokeLinecap="round"
        opacity="0.55"
      />
      {/* Soft top bevel */}
      <path
        d="M34 36
           C58 24 82 20 110 20
           C138 20 162 24 186 36"
        fill="none"
        stroke="#5a5a5a"
        strokeWidth="1"
        strokeLinecap="round"
        opacity="0.35"
      />
      {/* Neck socket where the chrome stem seats */}
      <circle cx="110" cy="18" r="3.2" fill="#0a0a0a" />
      <circle cx="110" cy="18" r="1.5" fill="#2e2e2e" />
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
  const uid = useId().replace(/:/g, "");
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
            {SHOWROOM_APPAREL.map((item, index) => {
              const color = colorFor(item);
              const facing = facingId === item.id;
              const gid = `${uid}-${index}`;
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
                    {/*
                      One rigid visual unit: hook + shoulders + garment share
                      transform-origin at the hook/rail contact point.
                    */}
                    <span className="showroom-hanger__visual">
                      {/* Shoulders behind the garment (collar sits in front). */}
                      <span className="showroom-hanger__body" aria-hidden>
                        <HangerShoulders gradId={gid} />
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

                      {/* Chrome hook in front — seats on the rail, drops into collar. */}
                      <span className="showroom-hanger__hook" aria-hidden>
                        <HangerHook gradId={gid} />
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
