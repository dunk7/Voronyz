"use client";

import Link from "next/link";
import SoftImage from "@/components/ui/SoftImage";
import { formatCentsAsCurrency } from "@/lib/money";
import {
  SHOWROOM_FOOTWEAR,
  showroomFootwearHref,
  showroomHeroForColor,
} from "@/lib/showroom";
import "./footwear-shelf-wall.css";

function priceLabel(cents: number) {
  return formatCentsAsCurrency(cents).replace(/\.00$/, "");
}

/**
 * All Footwear display wall — pure white studio with floating shadows.
 * Every shoe is a direct prefetch Link to its real PDP (swipeable angles,
 * size/colorway/buy). No drawer, no shelf indicator bars.
 */
export default function FootwearShelfWall() {
  const items = SHOWROOM_FOOTWEAR;

  return (
    <section className="fsw" aria-labelledby="footwear-shelf-wall-heading">
      <div className="fsw__grid-frame" aria-hidden />

      <div className="fsw__inner">
        <header className="fsw__intro">
          <p className="fsw__eyebrow">Voronyz / Footwear</p>
          <h1 id="footwear-shelf-wall-heading" className="fsw__title">
            3D-printed footwear
          </h1>
          <p className="fsw__hint">Select a silhouette. Find your pair.</p>
        </header>

        {/* Desktop wall */}
        <div className="fsw__wall" role="list">
          <div className="fsw__wall-row">
            {items.map((item, index) => {
              const color = item.colors[0] ?? "black";
              return (
                <Link
                  key={item.id}
                  href={showroomFootwearHref(item, color)}
                  prefetch
                  role="listitem"
                  className="fsw__cell cursor-pointer"
                  aria-label={`${item.name}, ${priceLabel(item.priceCents)}`}
                >
                  <div
                    className={`fsw__shoe${
                      color === "white" ? " fsw__shoe--white" : ""
                    }`}
                  >
                    <SoftImage
                      src={showroomHeroForColor(item, color)}
                      alt={item.alt}
                      fill
                      className="fsw__shoe-img"
                      sizes="(max-width: 1024px) 20vw, 22rem"
                      priority={index < 5}
                      showLogoPlaceholder={false}
                    />
                  </div>
                  <div className="fsw__label">
                    <p className="fsw__label-name">{item.name}</p>
                    <p className="fsw__label-price">
                      {priceLabel(item.priceCents)}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Mobile 2-column grid */}
        <div className="fsw__mobile">
          <div className="fsw__mobile-grid" role="list">
            {items.map((item, index) => {
              const color = item.colors[0] ?? "black";
              return (
                <Link
                  key={item.id}
                  href={showroomFootwearHref(item, color)}
                  prefetch
                  role="listitem"
                  className="fsw__m-cell cursor-pointer"
                  aria-label={`${item.name}, ${priceLabel(item.priceCents)}`}
                >
                  <div
                    className={`fsw__m-shoe${
                      color === "white" ? " fsw__shoe--white" : ""
                    }`}
                  >
                    <SoftImage
                      src={showroomHeroForColor(item, color)}
                      alt={item.alt}
                      fill
                      className="fsw__shoe-img"
                      sizes="42vw"
                      priority={index < 4}
                      showLogoPlaceholder={false}
                    />
                  </div>
                  <div className="fsw__m-meta">
                    <p className="fsw__m-name">{item.name}</p>
                    <p className="fsw__m-price">
                      {priceLabel(item.priceCents)}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>

        <footer className="fsw__footer">
          <span>
            <span className="fsw__footer-dot" aria-hidden />
            Series 01 / {items.length} silhouettes
          </span>
          <span className="fsw__footer-center">Select a silhouette</span>
          <span>Voronyz</span>
        </footer>
      </div>
    </section>
  );
}
