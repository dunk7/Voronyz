"use client";

import { useCallback, useEffect, useState } from "react";
import { SHOWROOM_APPAREL, type ShowroomApparelItem } from "@/lib/showroom";
import { ApparelBuyControls } from "./ShowroomBuyControls";

type Props = {
  active: boolean;
};

export default function ApparelRack({ active }: Props) {
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [colorById, setColorById] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    for (const item of SHOWROOM_APPAREL) {
      init[item.id] = item.colors[0] ?? "black";
    }
    return init;
  });

  const focused =
    SHOWROOM_APPAREL.find((item) => item.id === focusedId) ?? null;

  const clearFocus = useCallback(() => setFocusedId(null), []);

  useEffect(() => {
    if (!active) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") clearFocus();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, clearFocus]);

  useEffect(() => {
    if (!active) setFocusedId(null);
  }, [active]);

  function colorFor(item: ShowroomApparelItem) {
    return colorById[item.id] ?? item.colors[0] ?? "black";
  }

  if (focused) {
    const color = colorFor(focused);
    return (
      <div
        className="showroom-apparel-focus"
        role="dialog"
        aria-label={`${focused.name} details`}
      >
        <div className="showroom-thumb-rail" role="list" aria-label="Other apparel">
          {SHOWROOM_APPAREL.filter((item) => item.id !== focused.id).map((item) => (
            <button
              key={item.id}
              type="button"
              role="listitem"
              className="showroom-thumb"
              aria-current={false}
              onClick={() => setFocusedId(item.id)}
              aria-label={`View ${item.name}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={item.imageForColor(colorFor(item))} alt="" />
            </button>
          ))}
        </div>

        <div className="showroom-apparel-hero">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={focused.imageForColor(color)}
            alt={focused.alt}
            className="absolute inset-0 h-full w-full object-contain object-top"
            draggable={false}
          />
        </div>

        <ApparelBuyControls
          item={focused}
          color={color}
          onColorChange={(next) =>
            setColorById((prev) => ({ ...prev, [focused.id]: next }))
          }
          onBack={clearFocus}
        />
      </div>
    );
  }

  return (
    <div className="showroom-rack">
      <div className="showroom-rod" aria-hidden />
      <div className="showroom-hangers" role="list" aria-label="Apparel rack">
        {SHOWROOM_APPAREL.map((item) => {
          const color = colorFor(item);
          return (
            <button
              key={item.id}
              type="button"
              role="listitem"
              className="showroom-hanger"
              onClick={() => setFocusedId(item.id)}
              aria-label={`View ${item.name}`}
            >
              <span className="showroom-hanger__hook" aria-hidden />
              <span className="showroom-hanger__img relative block">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.imageForColor(color)}
                  alt={item.alt}
                  className="absolute inset-0 h-full w-full object-contain object-top"
                  draggable={false}
                />
              </span>
              <span className="showroom-hanger__name">{item.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
