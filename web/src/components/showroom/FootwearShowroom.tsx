"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import FootwearRecolorImage from "@/components/FootwearRecolorImage";
import { slipOnsHeroForColor } from "@/lib/footwear";
import {
  SHOWROOM_FOOTWEAR,
  showroomFocusSide,
  type ShowroomFootwearItem,
} from "@/lib/showroom";
import TurntableViewer from "./TurntableViewer";
import { FootwearBuyControls } from "./ShowroomBuyControls";

function shelfHero(item: ShowroomFootwearItem, color?: string) {
  if (item.productSlug === "slip-ons") {
    return slipOnsHeroForColor(color) || item.heroImage;
  }
  return item.heroImage;
}

function ShelfVisual({
  item,
  lit,
  interactive,
  color,
}: {
  item: ShowroomFootwearItem;
  lit?: boolean;
  interactive?: boolean;
  color?: string;
}) {
  const hero = shelfHero(item, color);
  const turntableAngles =
    item.productSlug === "slip-ons" && color && color !== "black"
      ? [hero]
      : item.angles;

  return (
    <>
      <span className={`showroom-spot ${lit ? "" : ""}`} aria-hidden />
      <div className="showroom-product">
        {interactive ? (
          <TurntableViewer
            angles={turntableAngles}
            alt={item.alt}
            color={color}
            supportsRecolor={item.supportsRecolor}
            spin360={item.spin360}
          />
        ) : item.supportsRecolor ? (
          <FootwearRecolorImage
            src={hero}
            alt={item.alt}
            color={color ?? "black"}
            className="showroom-product__img"
            draggable={false}
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={hero}
            alt={item.alt}
            className="showroom-product__img"
            draggable={false}
          />
        )}
      </div>
      <div className="showroom-glass" aria-hidden />
      <div className="showroom-label">
        <span className="showroom-label__name">{item.name}</span>
        <span className="showroom-label__series">{item.series} / SERIES</span>
      </div>
    </>
  );
}

type Props = {
  active: boolean;
};

export default function FootwearShowroom({ active }: Props) {
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [focusColor, setFocusColor] = useState("black");
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [carouselIndex, setCarouselIndex] = useState(0);
  const trackRef = useRef<HTMLDivElement>(null);
  const focused = SHOWROOM_FOOTWEAR.find((item) => item.id === focusedId) ?? null;
  const focusIndex = focused
    ? SHOWROOM_FOOTWEAR.findIndex((item) => item.id === focused.id)
    : -1;
  const panelSide = focusIndex >= 0 ? showroomFocusSide(focusIndex) : "left";

  const clearFocus = useCallback(() => setFocusedId(null), []);

  const openFocus = useCallback((item: ShowroomFootwearItem) => {
    setFocusColor(item.colors[0] ?? "black");
    setFocusedId(item.id);
  }, []);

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

  const onCarouselScroll = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    const slides = Array.from(el.children) as HTMLElement[];
    if (slides.length === 0) return;
    const mid = el.scrollLeft + el.clientWidth / 2;
    let best = 0;
    let bestDist = Number.POSITIVE_INFINITY;
    slides.forEach((slide, i) => {
      const center = slide.offsetLeft + slide.offsetWidth / 2;
      const dist = Math.abs(center - mid);
      if (dist < bestDist) {
        bestDist = dist;
        best = i;
      }
    });
    setCarouselIndex(best);
  }, []);

  function scrollToSlide(index: number) {
    const el = trackRef.current;
    const slide = el?.children[index] as HTMLElement | undefined;
    slide?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    setCarouselIndex(index);
  }

  /* ── Focused detail (shared mobile/desktop structure via CSS) ── */
  if (focused) {
    return (
      <div className="showroom-focus" role="dialog" aria-label={`${focused.name} details`}>
        <div className="showroom-focus__hero md:hidden">
          <div className="showroom-shelf showroom-shelf--lit showroom-shelf--focus">
            <ShelfVisual item={focused} lit interactive color={focusColor} />
          </div>
        </div>

        {/* Desktop: docked shelf + panel */}
        <div className="hidden md:contents">
          <div
            className={`showroom-shelf showroom-shelf--lit showroom-shelf--focus showroom-shelf--dock-${
              panelSide === "left" ? "right" : "left"
            }`}
          >
            <ShelfVisual item={focused} lit interactive color={focusColor} />
          </div>
        </div>

        <div
          className={`showroom-focus__panel showroom-focus__panel--${panelSide}`}
        >
          <FootwearBuyControls
            item={focused}
            color={focusColor}
            onColorChange={setFocusColor}
            onBack={clearFocus}
          />
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Desktop shelves */}
      <div className="showroom-shelves" role="list" aria-label="Footwear showroom">
        {SHOWROOM_FOOTWEAR.map((item) => {
          const lit = hoveredId === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="listitem"
              data-product={item.id}
              className={`showroom-shelf ${lit ? "showroom-shelf--lit" : ""}`}
              onMouseEnter={() => setHoveredId(item.id)}
              onMouseLeave={() => setHoveredId(null)}
              onFocus={() => setHoveredId(item.id)}
              onBlur={() => setHoveredId(null)}
              onClick={() => openFocus(item)}
              aria-label={`View ${item.name}`}
            >
              <ShelfVisual item={item} lit={lit} />
            </button>
          );
        })}
      </div>

      {/* Mobile carousel */}
      <div className="showroom-carousel">
        <div
          ref={trackRef}
          className="showroom-carousel__track"
          onScroll={onCarouselScroll}
          role="list"
          aria-label="Footwear carousel"
        >
          {SHOWROOM_FOOTWEAR.map((item, index) => (
            <button
              key={item.id}
              type="button"
              role="listitem"
              data-product={item.id}
              className={`showroom-carousel__slide showroom-shelf ${
                carouselIndex === index ? "showroom-shelf--lit" : ""
              }`}
              onClick={() => openFocus(item)}
              aria-label={`View ${item.name}`}
            >
              <ShelfVisual item={item} lit={carouselIndex === index} />
            </button>
          ))}
        </div>
        <div className="showroom-carousel__dots" role="tablist" aria-label="Models">
          {SHOWROOM_FOOTWEAR.map((item, index) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              className="showroom-carousel__dot"
              aria-current={carouselIndex === index}
              onClick={() => scrollToSlide(index)}
            >
              {item.name.split(" ").slice(0, 2).join(" ")}
            </button>
          ))}
        </div>
      </div>
    </>
  );
}
