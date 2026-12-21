"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  SHOWROOM_APPAREL,
  type ShowroomApparelItem,
} from "@/lib/showroom";
import { formatCentsAsCurrency } from "@/lib/money";

type Props = {
  active: boolean;
};

/** Realistic coat hanger hooked over the steel rail. */
function CoatHanger() {
  return (
    <svg
      className="showroom-hanger__svg"
      viewBox="0 0 120 48"
      aria-hidden
      focusable="false"
    >
      {/* Hook wrapping over the bar */}
      <path
        d="M60 2c-7.5 0-13.5 5.2-13.5 11.6 0 3.2 1.4 6 3.6 8.1"
        fill="none"
        stroke="#2a2a2a"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle cx="60" cy="4.5" r="2.1" fill="#1a1a1a" />
      {/* Neck stem */}
      <path
        d="M50.5 21.5 L60 28 L69.5 21.5"
        fill="none"
        stroke="#1f1f1f"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Contoured shoulders */}
      <path
        d="M12 40 C28 28, 44 26, 60 26 C76 26, 92 28, 108 40"
        fill="none"
        stroke="#1a1a1a"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="M18 41.5 C32 32, 46 30.5, 60 30.5 C74 30.5, 88 32, 102 41.5"
        fill="none"
        stroke="#3a3a3a"
        strokeWidth="1.4"
        strokeLinecap="round"
        opacity="0.55"
      />
    </svg>
  );
}

/**
 * Boutique apparel rail — full-width brushed bar that scrolls with the
 * hangers. Garments rest on a diagonal; first click faces forward, second
 * click opens the real product page.
 */
export default function ApparelRack({ active }: Props) {
  const router = useRouter();
  const [facingId, setFacingId] = useState<string | null>(null);

  const clearFacing = useCallback(() => setFacingId(null), []);

  useEffect(() => {
    if (!active) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") clearFacing();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, clearFacing]);

  useEffect(() => {
    if (!active) setFacingId(null);
  }, [active]);

  function colorFor(item: ShowroomApparelItem) {
    return item.colors[0] ?? "black";
  }

  function onGarmentActivate(item: ShowroomApparelItem) {
    if (facingId === item.id) {
      router.push(`/products/${item.productSlug}`);
      return;
    }
    setFacingId(item.id);
  }

  if (!active) return null;

  return (
    <div className="showroom-rack">
      <div className="showroom-rack-scroll">
        <div className="showroom-rack-track">
          <div className="showroom-rod" aria-hidden />
          <div className="showroom-hangers" role="list" aria-label="Apparel rack">
            {SHOWROOM_APPAREL.map((item, index) => {
              const color = colorFor(item);
              const facing = facingId === item.id;
              const angleClass =
                index % 2 === 0
                  ? "showroom-hanger--angle-left"
                  : "showroom-hanger--angle-right";
              return (
                <button
                  key={item.id}
                  type="button"
                  role="listitem"
                  className={`showroom-hanger ${angleClass} ${
                    facing ? "showroom-hanger--facing" : ""
                  }`}
                  onClick={() => onGarmentActivate(item)}
                  aria-label={
                    facing
                      ? `View ${item.name} product page`
                      : `Select ${item.name}`
                  }
                  aria-pressed={facing}
                >
                  {/* Rotate only the garment visual — keep title labels flat & unclipped. */}
                  <span className="showroom-hanger__visual">
                    <span className="showroom-hanger__hook" aria-hidden>
                      <CoatHanger />
                    </span>
                    <span className="showroom-hanger__img relative block">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.imageForColor(color)}
                        alt={item.alt}
                        className="absolute inset-0 h-full w-full object-contain object-top"
                        draggable={false}
                      />
                    </span>
                  </span>
                  <span className="showroom-hanger__meta">
                    <span className="showroom-hanger__name">{item.name}</span>
                    {facing ? (
                      <>
                        <span className="showroom-hanger__price">
                          {formatCentsAsCurrency(item.priceCents)}
                        </span>
                        <span className="showroom-hanger__cue">View product</span>
                      </>
                    ) : null}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
