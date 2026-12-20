"use client";

import { useState } from "react";
import {
  showroomHasApparel,
  type ShowroomMode,
} from "@/lib/showroom";
import FootwearShowroom from "./FootwearShowroom";
import ApparelRack from "./ApparelRack";
import "./showroom.css";

/**
 * Flagship interactive Showroom — dark concrete footwear shelves +
 * light apparel hanging rack with a floating mode dock.
 */
export default function ShowroomExperience() {
  const hasApparel = showroomHasApparel();
  const [mode, setMode] = useState<ShowroomMode>("footwear");

  return (
    <section
      className="showroom-root"
      id="showroom"
      aria-label="Voronyz showroom"
    >
      <h1 className="showroom-sr-only">3D-printed footwear showroom</h1>

      <div
        className={`showroom-stage showroom-stage--${mode}`}
        data-mode={mode}
      >
        {mode === "footwear" ? (
          <FootwearShowroom active={mode === "footwear"} />
        ) : (
          <ApparelRack active={mode === "apparel"} />
        )}

        {hasApparel ? (
          <div className="showroom-dock" role="tablist" aria-label="Showroom mode">
            <button
              type="button"
              role="tab"
              className="showroom-dock__btn"
              aria-pressed={mode === "footwear"}
              aria-selected={mode === "footwear"}
              onClick={() => setMode("footwear")}
            >
              Footwear
            </button>
            <button
              type="button"
              role="tab"
              className="showroom-dock__btn"
              aria-pressed={mode === "apparel"}
              aria-selected={mode === "apparel"}
              onClick={() => setMode("apparel")}
            >
              Apparel
            </button>
          </div>
        ) : null}
      </div>
    </section>
  );
}
