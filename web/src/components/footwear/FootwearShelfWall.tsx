"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import SoftImage from "@/components/ui/SoftImage";
import {
  footwearColorLabel,
  footwearColorSwatch,
} from "@/lib/footwearColors";
import {
  sizesForFootwearProduct,
  type FootwearGender,
} from "@/lib/footwearSizing";
import { formatCentsAsCurrency } from "@/lib/money";
import { addShowroomLineToCart } from "@/lib/showroomCart";
import {
  SHOWROOM_FOOTWEAR,
  showroomFootwearHref,
  showroomHeroForColor,
} from "@/lib/showroom";
import "./footwear-shelf-wall.css";

const GENDER_OPTIONS: { id: FootwearGender; label: string }[] = [
  { id: "men", label: "Men's" },
  { id: "women", label: "Women's" },
  { id: "kids", label: "Kids'" },
];

const MOBILE_MQ = "(max-width: 760px)";
const PUSH_MS = 450;
const TOUCH_MOVE_CANCEL_PX = 12;

function priceLabel(cents: number) {
  return formatCentsAsCurrency(cents).replace(/\.00$/, "");
}

function useIsMobile() {
  const [mobile, setMobile] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(MOBILE_MQ);
    const sync = () => setMobile(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  return mobile;
}

type ColorMap = Record<string, string>;

/**
 * All Footwear display wall — glass shelves on a pure white studio wall.
 * Desktop: hover illuminates the shelf; click pushes into a close-up buy panel.
 * Mobile: 2-column grid + sticky bottom dock; second tap / CTA opens the panel.
 */
export default function FootwearShelfWall() {
  const items = SHOWROOM_FOOTWEAR;
  const isMobile = useIsMobile();

  const [colors, setColors] = useState<ColorMap>(() =>
    Object.fromEntries(items.map((item) => [item.id, item.colors[0] ?? "black"])),
  );
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [mobileSelectedId, setMobileSelectedId] = useState<string | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [gender, setGender] = useState<FootwearGender>("men");
  const [size, setSize] = useState("9");
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);

  const closeTimer = useRef<number | null>(null);
  const touchRef = useRef<{ id: string; x: number; y: number } | null>(null);
  const [portalReady, setPortalReady] = useState(false);

  useEffect(() => {
    setPortalReady(true);
  }, []);

  const detailItem = useMemo(
    () => items.find((item) => item.id === detailId) ?? null,
    [items, detailId],
  );
  const mobileSelected = useMemo(
    () => items.find((item) => item.id === mobileSelectedId) ?? null,
    [items, mobileSelectedId],
  );

  const detailColor = detailItem
    ? colors[detailItem.id] ?? detailItem.colors[0] ?? "black"
    : "black";

  const sizes = useMemo(
    () =>
      detailItem
        ? [...sizesForFootwearProduct(detailItem.productSlug, gender)]
        : [],
    [detailItem, gender],
  );

  const setColor = useCallback((id: string, color: string) => {
    setColors((prev) => ({ ...prev, [id]: color }));
    setAdded(false);
  }, []);

  const openDetail = useCallback((id: string) => {
    if (closeTimer.current) {
      window.clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
    setDetailId(id);
    setAdded(false);
    setAdding(false);
    // Double-rAF so the enter transition runs from the closed state.
    requestAnimationFrame(() => {
      requestAnimationFrame(() => setDetailOpen(true));
    });
  }, []);

  const closeDetail = useCallback(() => {
    setDetailOpen(false);
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => {
      setDetailId(null);
      closeTimer.current = null;
    }, PUSH_MS);
  }, []);

  useEffect(() => {
    if (!detailId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeDetail();
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [detailId, closeDetail]);

  useEffect(() => {
    if (!detailItem) return;
    const next = sizesForFootwearProduct(detailItem.productSlug, gender);
    if (!next.includes(size as (typeof next)[number])) {
      setSize(next[0] ?? size);
    }
  }, [detailItem, gender, size]);

  useEffect(() => {
    return () => {
      if (closeTimer.current) window.clearTimeout(closeTimer.current);
    };
  }, []);

  async function addToBag() {
    if (!detailItem || adding) return;
    setAdding(true);
    try {
      const result = await addShowroomLineToCart({
        productSlug: detailItem.productSlug,
        productName: detailItem.name,
        color: detailColor,
        size,
        gender,
        image: showroomHeroForColor(detailItem, detailColor),
        priceCents: detailItem.priceCents,
      });
      if (result.ok) setAdded(true);
    } finally {
      setAdding(false);
    }
  }

  function onDesktopEnter(id: string) {
    if (isMobile) return;
    setHoveredId(id);
  }

  function onDesktopLeave() {
    if (isMobile) return;
    setHoveredId(null);
  }

  function onDesktopClick(id: string) {
    if (isMobile) return;
    openDetail(id);
  }

  function onMobilePointerDown(e: ReactPointerEvent, id: string) {
    if (e.pointerType === "mouse") return;
    touchRef.current = { id, x: e.clientX, y: e.clientY };
  }

  function onMobileActivate(id: string) {
    if (mobileSelectedId === id) {
      openDetail(id);
      return;
    }
    setMobileSelectedId(id);
  }

  function onMobilePointerUp(e: ReactPointerEvent, id: string) {
    const start = touchRef.current;
    touchRef.current = null;
    if (e.pointerType === "mouse") {
      onMobileActivate(id);
      return;
    }
    if (!start || start.id !== id) return;
    const dx = Math.abs(e.clientX - start.x);
    const dy = Math.abs(e.clientY - start.y);
    if (dx > TOUCH_MOVE_CANCEL_PX || dy > TOUCH_MOVE_CANCEL_PX) return;
    onMobileActivate(id);
  }

  const litId = detailOpen
    ? detailId
    : isMobile
      ? mobileSelectedId
      : hoveredId;

  const neighborLeft = detailItem
    ? items[(items.findIndex((i) => i.id === detailItem.id) - 1 + items.length) % items.length]
    : null;
  const neighborRight = detailItem
    ? items[(items.findIndex((i) => i.id === detailItem.id) + 1) % items.length]
    : null;

  return (
    <section className="fsw" aria-labelledby="footwear-shelf-wall-heading">
      <div className="fsw__grid-frame" aria-hidden />

      <div className="fsw__inner">
        <header className="fsw__intro">
          <p className="fsw__eyebrow">Voronyz / Footwear</p>
          <h1 id="footwear-shelf-wall-heading" className="fsw__title">
            3D-printed footwear
          </h1>
          <p className="fsw__hint">
            {isMobile
              ? "Tap a silhouette. Find your pair."
              : "Hover to illuminate. Select to explore."}
          </p>
        </header>

        {/* Desktop wall */}
        <div className="fsw__wall" role="list">
          <div className="fsw__wall-row">
            {items.map((item, index) => {
              const color = colors[item.id] ?? "black";
              const lit = litId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="listitem"
                  className={`fsw__cell${lit ? " is-lit" : ""}`}
                  aria-label={`${item.name}, ${priceLabel(item.priceCents)}`}
                  onMouseEnter={() => onDesktopEnter(item.id)}
                  onMouseLeave={onDesktopLeave}
                  onFocus={() => onDesktopEnter(item.id)}
                  onBlur={onDesktopLeave}
                  onClick={() => onDesktopClick(item.id)}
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
                      sizes="(max-width: 1024px) 18vw, 14rem"
                      priority={index < 5}
                      showLogoPlaceholder={false}
                    />
                  </div>
                  <div className="fsw__shelf" aria-hidden />
                  <div className="fsw__label">
                    <p className="fsw__label-name">{item.name}</p>
                    <p className="fsw__label-price">
                      {priceLabel(item.priceCents)}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Mobile 2-column grid */}
        <div className="fsw__mobile">
          <div className="fsw__mobile-grid" role="list">
            {items.map((item, index) => {
              const color = colors[item.id] ?? "black";
              const selected = mobileSelectedId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="listitem"
                  className={`fsw__m-cell${selected ? " is-selected" : ""}`}
                  aria-pressed={selected}
                  aria-label={`${item.name}, ${priceLabel(item.priceCents)}`}
                  onPointerDown={(e) => onMobilePointerDown(e, item.id)}
                  onPointerUp={(e) => onMobilePointerUp(e, item.id)}
                  onPointerCancel={() => {
                    touchRef.current = null;
                  }}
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
                  <div
                    className={`fsw__shelf${selected ? " is-lit" : ""}`}
                    aria-hidden
                  />
                  <div className="fsw__m-meta">
                    <p className="fsw__m-name">{item.name}</p>
                    <p className="fsw__m-price">
                      {priceLabel(item.priceCents)}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <footer className="fsw__footer">
          <span>
            <span className="fsw__footer-dot" aria-hidden />
            Series 01 / {items.length} silhouettes
          </span>
          <span className="fsw__footer-center">
            Hover to illuminate. Select to explore.
          </span>
          <span>Voronyz</span>
        </footer>
      </div>

      {portalReady
        ? createPortal(
            <>
              {/* Mobile sticky dock — portaled above the site chrome */}
              <div
                className={`fsw__dock${
                  mobileSelected && !detailOpen ? " is-open" : ""
                }`}
                role="dialog"
                aria-label={
                  mobileSelected
                    ? `Quick shop ${mobileSelected.name}`
                    : undefined
                }
                aria-hidden={!mobileSelected || detailOpen}
              >
                {mobileSelected ? (
                  <>
                    <div className="fsw__dock-copy">
                      <p className="fsw__dock-name">{mobileSelected.name}</p>
                      <p className="fsw__dock-sub">
                        {footwearColorLabel(
                          colors[mobileSelected.id] ??
                            mobileSelected.colors[0] ??
                            "black",
                        )}{" "}
                        / {priceLabel(mobileSelected.priceCents)}
                      </p>
                    </div>
                    <button
                      type="button"
                      className="fsw__dock-cta"
                      onClick={() => openDetail(mobileSelected.id)}
                    >
                      View product
                    </button>
                  </>
                ) : null}
              </div>

              {/* Push-in detail — portaled so z-index clears the site header */}
              {detailItem ? (
                <div
                  className={`fsw__detail${detailOpen ? " is-open" : ""}`}
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="fsw-detail-title"
                >
                  <div className="fsw__detail-grid-frame" aria-hidden />
                  <button
                    type="button"
                    className="fsw__back"
                    onClick={closeDetail}
                  >
                    ← Back to wall
                  </button>

                  <div className="fsw__neighbors" aria-hidden>
                    {neighborLeft ? (
                      <div className="fsw__neighbor fsw__neighbor--left">
                        <SoftImage
                          src={showroomHeroForColor(
                            neighborLeft,
                            colors[neighborLeft.id] ?? "black",
                          )}
                          alt=""
                          fill
                          className="fsw__shoe-img"
                          sizes="11rem"
                          showLogoPlaceholder={false}
                        />
                      </div>
                    ) : null}
                    {neighborRight ? (
                      <div className="fsw__neighbor fsw__neighbor--right">
                        <SoftImage
                          src={showroomHeroForColor(
                            neighborRight,
                            colors[neighborRight.id] ?? "black",
                          )}
                          alt=""
                          fill
                          className="fsw__shoe-img"
                          sizes="11rem"
                          showLogoPlaceholder={false}
                        />
                      </div>
                    ) : null}
                  </div>

                  <div className="fsw__detail-stage">
                    <div className="fsw__detail-hero">
                      <div className="fsw__detail-copy">
                        <p className="fsw__detail-kicker">
                          Voronyz / {detailItem.series}
                        </p>
                        <h2 id="fsw-detail-title" className="fsw__detail-name">
                          {detailItem.name}
                        </h2>
                        <p className="fsw__detail-desc">
                          {detailItem.description}
                        </p>
                      </div>

                      <div
                        className={`fsw__detail-shoe-wrap${
                          detailColor === "white" ? " fsw__shoe--white" : ""
                        }`}
                      >
                        <SoftImage
                          src={showroomHeroForColor(detailItem, detailColor)}
                          alt={detailItem.alt}
                          fill
                          className="fsw__shoe-img"
                          sizes="(max-width: 760px) 80vw, 28rem"
                          priority
                          showLogoPlaceholder={false}
                        />
                      </div>
                      <div
                        className="fsw__shelf fsw__detail-shelf is-lit"
                        aria-hidden
                      />
                    </div>

                    <aside className="fsw__panel">
                      <div className="fsw__panel-head">
                        <div>
                          <p className="fsw__panel-series">
                            Series 01 / Footwear
                          </p>
                          <p className="fsw__panel-colorway">
                            {footwearColorLabel(detailColor)}
                          </p>
                        </div>
                        <p className="fsw__panel-price">
                          {priceLabel(detailItem.priceCents)}
                        </p>
                      </div>

                      <div className="fsw__field">
                        <span className="fsw__field-label">Colorway</span>
                        <div
                          className="fsw__swatches"
                          role="group"
                          aria-label="Colorway"
                        >
                          {detailItem.colors.map((c) => (
                            <button
                              key={c}
                              type="button"
                              className="fsw__swatch"
                              aria-pressed={detailColor === c}
                              onClick={() => setColor(detailItem.id, c)}
                            >
                              <span
                                className="fsw__swatch-chip"
                                style={{
                                  backgroundColor: footwearColorSwatch(c),
                                }}
                                aria-hidden
                              />
                              {footwearColorLabel(c)}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="fsw__field">
                        <span className="fsw__field-label">Size</span>
                        <div
                          className="fsw__gender"
                          role="radiogroup"
                          aria-label="Gender"
                        >
                          {GENDER_OPTIONS.map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              role="radio"
                              className="fsw__gender-btn"
                              aria-pressed={gender === opt.id}
                              aria-checked={gender === opt.id}
                              onClick={() => {
                                setGender(opt.id);
                                setAdded(false);
                              }}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                        <div
                          className="fsw__sizes"
                          role="group"
                          aria-label="Size"
                        >
                          {sizes.map((s) => (
                            <button
                              key={`${gender}-${s}`}
                              type="button"
                              className="fsw__size"
                              aria-pressed={size === s}
                              onClick={() => {
                                setSize(s);
                                setAdded(false);
                              }}
                            >
                              {s}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="fsw__actions">
                        {added ? (
                          <Link
                            href="/cart"
                            className="fsw__btn fsw__btn--primary"
                          >
                            View bag
                          </Link>
                        ) : (
                          <button
                            type="button"
                            className="fsw__btn fsw__btn--primary"
                            disabled={adding}
                            onClick={addToBag}
                          >
                            {adding ? "Adding…" : "Add to bag"}
                          </button>
                        )}
                        <Link
                          href={showroomFootwearHref(detailItem, detailColor)}
                          className="fsw__btn fsw__btn--ghost"
                        >
                          View full product
                        </Link>
                      </div>
                    </aside>
                  </div>
                </div>
              ) : null}
            </>,
            document.body,
          )
        : null}
    </section>
  );
}
