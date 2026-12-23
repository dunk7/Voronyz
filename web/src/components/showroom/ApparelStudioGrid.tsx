"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  SHOWROOM_APPAREL,
  showroomApparelHref,
} from "@/lib/showroom";
import { formatCentsAsCurrency } from "@/lib/money";
import { getApparelImagesForColor, getApparelItem } from "@/lib/apparel";

type Props = {
  active: boolean;
};

function priceLabel(cents: number) {
  return formatCentsAsCurrency(cents).replace(/\.00$/, "");
}

/**
 * Clean white-studio apparel gallery — no scroll-hijack, no sticky scrub,
 * no hangers. Front/back hover (desktop) or tap toggle (mobile) with
 * instant prefetch Links to each apparel PDP.
 */
export default function ApparelStudioGrid({ active }: Props) {
  const [flipped, setFlipped] = useState<Record<string, boolean>>({});

  if (!active) return null;

  return (
    <div className="apparel-studio" data-apparel-white-stage="">
      <header className="apparel-studio__header">
        <p className="apparel-studio__kicker">
          Apparel
          <span className="apparel-studio__kicker-sep" aria-hidden>
            /
          </span>
          Studio
        </p>
        <h2 className="apparel-studio__title">Apparel</h2>
        <p className="apparel-studio__lede">
          Heavyweight Tee &amp; The Atelier Hoodie — $20.
        </p>
      </header>

      <div className="apparel-studio__grid" role="list">
        {SHOWROOM_APPAREL.map((item) => {
          const color = item.colors[0] ?? "black";
          const catalog = getApparelItem(item.productSlug);
          const gallery = catalog
            ? getApparelImagesForColor(catalog, color)
            : [item.imageForColor(color)];
          const front = item.imageForColor(color);
          const back =
            gallery.find((src) => /back/i.test(src)) ??
            gallery[1] ??
            gallery[0] ??
            front;
          const showBack = Boolean(flipped[item.id]);
          const href = showroomApparelHref(item, color);
          const light = color === "white" || color === "grey" || color === "gray";

          return (
            <article
              key={item.id}
              role="listitem"
              className="apparel-studio__card"
            >
              <Link
                href={href}
                prefetch
                className="apparel-studio__hit cursor-pointer"
                aria-label={`Shop ${item.name} — ${priceLabel(item.priceCents)}`}
              >
                <div
                  className={`apparel-studio__stage${
                    light ? " apparel-studio__stage--light" : ""
                  }`}
                  onMouseEnter={() => {
                    if (typeof window !== "undefined" && window.matchMedia("(hover: hover)").matches) {
                      setFlipped((prev) => ({ ...prev, [item.id]: true }));
                    }
                  }}
                  onMouseLeave={() => {
                    if (typeof window !== "undefined" && window.matchMedia("(hover: hover)").matches) {
                      setFlipped((prev) => ({ ...prev, [item.id]: false }));
                    }
                  }}
                >
                  <Image
                    src={showBack ? back : front}
                    alt={`${item.alt} — ${showBack ? "back" : "front"}`}
                    fill
                    sizes="(max-width: 767px) 46vw, (max-width: 1100px) 38vw, 22rem"
                    className="apparel-studio__img"
                    priority
                  />
                  <span className="apparel-studio__shadow" aria-hidden />
                </div>
                <div className="apparel-studio__meta">
                  <p className="apparel-studio__name">{item.name}</p>
                  <p className="apparel-studio__price">
                    {priceLabel(item.priceCents)}
                  </p>
                </div>
              </Link>
              <button
                type="button"
                className="apparel-studio__toggle"
                aria-pressed={showBack}
                aria-label={
                  showBack
                    ? `Show ${item.name} front`
                    : `Show ${item.name} back`
                }
                onClick={(e) => {
                  e.preventDefault();
                  setFlipped((prev) => ({
                    ...prev,
                    [item.id]: !prev[item.id],
                  }));
                }}
              >
                {showBack ? "Front" : "Back"}
              </button>
            </article>
          );
        })}
      </div>

      <div className="apparel-studio__footer">
        <Link href="/apparel" prefetch className="apparel-studio__shop">
          Shop all apparel
        </Link>
      </div>
    </div>
  );
}
