"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  FOOTWEAR_COLOR_LABELS,
  FOOTWEAR_COLOR_SWATCHES,
  ALIEN_NEON_GREEN_SWATCH,
} from "@/lib/footwearColors";
import {
  sizesForFootwearProduct,
  type FootwearGender,
} from "@/lib/footwearSizing";
import { formatCentsAsCurrency } from "@/lib/money";
import {
  apparelPriceCentsForSelection,
  getApparelItem,
  getApparelSizeOffer,
} from "@/lib/apparel";
import { addShowroomLineToCart } from "@/lib/showroomCart";
import {
  showroomHeroForColor,
  type ShowroomApparelItem,
  type ShowroomFootwearItem,
} from "@/lib/showroom";

const GENDER_OPTIONS: { id: FootwearGender; label: string }[] = [
  { id: "men", label: "Men's" },
  { id: "women", label: "Women's" },
  { id: "kids", label: "Kids'" },
];

function colorLabel(color: string) {
  return FOOTWEAR_COLOR_LABELS[color] || color.charAt(0).toUpperCase() + color.slice(1);
}

function colorSwatch(color: string) {
  if (color === "green") return ALIEN_NEON_GREEN_SWATCH;
  return FOOTWEAR_COLOR_SWATCHES[color] || color;
}

type FootwearProps = {
  item: ShowroomFootwearItem;
  color: string;
  onColorChange: (color: string) => void;
  onBack: () => void;
  tone?: "dark" | "light";
};

export function FootwearBuyControls({
  item,
  color,
  onColorChange,
  onBack,
}: FootwearProps) {
  const isStl = item.kind === "stl";
  const [gender, setGender] = useState<FootwearGender>("men");
  const [size, setSize] = useState(() => sizesForFootwearProduct(item.productSlug, "men")[0] ?? "9");
  const [loading, setLoading] = useState(false);
  const [added, setAdded] = useState(false);

  const sizes = useMemo(
    () => [...sizesForFootwearProduct(item.productSlug, gender)],
    [item.productSlug, gender]
  );

  async function add() {
    if (loading) return;
    setLoading(true);
    setAdded(false);
    try {
      const result = await addShowroomLineToCart({
        productSlug: item.productSlug,
        productName: item.name,
        color: isStl ? item.stlShoeId || item.id : color,
        size: isStl ? "Download" : size,
        gender: isStl ? null : gender,
        image: showroomHeroForColor(item, isStl ? "black" : color),
        priceCents: item.priceCents,
        stlShoeId: item.stlShoeId,
      });
      if (result.ok) setAdded(true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <p className="showroom-crumb">VORONYZ / SERIES {item.series}</p>
      <h2 className="showroom-title">{item.name}</h2>
      <p className="showroom-copy">{item.description}</p>
      <p className="showroom-price">{formatCentsAsCurrency(item.priceCents)}</p>
      {isStl ? <span className="showroom-badge">Digital STL file</span> : null}

      {!isStl ? (
        <>
          <div className="showroom-field">
            <span className="showroom-field__label">Color</span>
            <div className="showroom-swatches" role="group" aria-label="Color">
              {item.colors.map((c) => (
                <button
                  key={c}
                  type="button"
                  className="showroom-swatch"
                  aria-pressed={color === c}
                  onClick={() => {
                    onColorChange(c);
                    setAdded(false);
                  }}
                >
                  <span
                    className="showroom-swatch__dot"
                    style={{ backgroundColor: colorSwatch(c) }}
                  />
                  {colorLabel(c)}
                </button>
              ))}
            </div>
          </div>

          <div className="showroom-field">
            <span className="showroom-field__label">Size</span>
            <div className="showroom-gender" role="radiogroup" aria-label="Gender">
              {GENDER_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  className="showroom-gender__btn"
                  aria-pressed={gender === opt.id}
                  aria-checked={gender === opt.id}
                  onClick={() => {
                    setGender(opt.id);
                    const next = sizesForFootwearProduct(item.productSlug, opt.id);
                    setSize(next.includes(size as never) ? size : next[0] ?? size);
                    setAdded(false);
                  }}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <div className="showroom-sizes" role="group" aria-label="Size">
              {sizes.map((s) => (
                <button
                  key={`${gender}-${s}`}
                  type="button"
                  className="showroom-size"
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
        </>
      ) : null}

      {!isStl ? (
        <p className="showroom-hint">
          Full details on the product page.{" "}
          <Link href="/size-guide" className="underline underline-offset-2">
            Size guide
          </Link>
          .
        </p>
      ) : (
        <p className="showroom-hint">Downloads after checkout · $10 per shoe file.</p>
      )}

      <div className="showroom-actions">
        {added ? (
          <Link href="/cart" className="showroom-btn showroom-btn--primary" style={{ display: "grid", placeItems: "center", textDecoration: "none" }}>
            View bag
          </Link>
        ) : (
          <button
            type="button"
            className="showroom-btn showroom-btn--primary"
            disabled={loading}
            onClick={add}
          >
            {loading ? "Adding…" : "+ Add to bag"}
          </button>
        )}
        <button type="button" className="showroom-btn showroom-btn--ghost" onClick={onBack}>
          &lt; Back to showroom
        </button>
      </div>
    </div>
  );
}

type ApparelProps = {
  item: ShowroomApparelItem;
  color: string;
  onColorChange: (color: string) => void;
  onBack: () => void;
};

export function ApparelBuyControls({
  item,
  color,
  onColorChange,
  onBack,
}: ApparelProps) {
  const catalog = getApparelItem(item.productSlug);
  const [size, setSize] = useState(
    () => (item.sizes.includes("M") ? "M" : item.sizes[0] ?? "M")
  );
  const [loading, setLoading] = useState(false);
  const [added, setAdded] = useState(false);

  const priceCents = catalog
    ? apparelPriceCentsForSelection(catalog, { size, color })
    : item.priceCents;
  const offer = getApparelSizeOffer(item.productSlug, size, color);

  async function add() {
    if (loading) return;
    setLoading(true);
    setAdded(false);
    try {
      const result = await addShowroomLineToCart({
        productSlug: item.productSlug,
        productName: item.name,
        color,
        size,
        image: item.imageForColor(color),
        priceCents,
      });
      if (result.ok) setAdded(true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="showroom-apparel-card">
      <p className="showroom-crumb">APPAREL</p>
      <h2 className="showroom-title">{item.name}</h2>
      <p className="showroom-copy">{item.description}</p>
      <p className="showroom-price">
        {formatCentsAsCurrency(offer?.priceCents ?? priceCents)}
        {offer ? (
          <span style={{ marginLeft: "0.5rem", fontWeight: 500, opacity: 0.45, textDecoration: "line-through" }}>
            {formatCentsAsCurrency(offer.compareAtCents)}
          </span>
        ) : null}
      </p>

      <div className="showroom-field">
        <span className="showroom-field__label">Color</span>
        <div className="showroom-swatches" role="group" aria-label="Color">
          {item.colors.map((c) => (
            <button
              key={c}
              type="button"
              className="showroom-swatch"
              aria-pressed={color === c}
              onClick={() => {
                onColorChange(c);
                setAdded(false);
              }}
            >
              <span
                className="showroom-swatch__dot"
                style={{ backgroundColor: colorSwatch(c) }}
              />
              {colorLabel(c)}
            </button>
          ))}
        </div>
      </div>

      <div className="showroom-field">
        <span className="showroom-field__label">Size</span>
        <div className="showroom-sizes" role="group" aria-label="Size">
          {item.sizes.map((s) => (
            <button
              key={s}
              type="button"
              className="showroom-size"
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

      <div className="showroom-actions">
        {added ? (
          <Link href="/cart" className="showroom-btn showroom-btn--primary" style={{ display: "grid", placeItems: "center", textDecoration: "none" }}>
            View bag
          </Link>
        ) : (
          <button
            type="button"
            className="showroom-btn showroom-btn--primary"
            disabled={loading}
            onClick={add}
          >
            {loading ? "Adding…" : "Add to bag"}
          </button>
        )}
        <button type="button" className="showroom-btn showroom-btn--ghost" onClick={onBack}>
          &lt; Back
        </button>
      </div>
    </div>
  );
}
