"use client";
import { useMemo, useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { formatCentsAsCurrency, SHOP_PRICE_CLASS } from "@/lib/money";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { getApparelSizeOffer } from "@/lib/apparel";
import {
  trackAddToCart,
  trackColorSelected,
  trackSizeSelected,
} from "@/lib/analyticsClient";

function normalizeStudentName(value: string): string | null {
  const trimmed = value.trim();
  if (trimmed.length < 2 || trimmed.length > 80) return null;
  return trimmed;
}
import SalePrice from "@/components/ui/SalePrice";
import { RECOVERY_AIR_SLIDES_PRICE_CENTS, slipOnsHeroForColor } from "@/lib/footwear";
import {
  footwearSizeConversionHint,
  parseFootwearGender,
  readStoredFootwearGender,
  resolveSizeAfterGenderChange,
  sizesForFootwearGender,
  sizesForFootwearProduct,
  writeStoredFootwearGender,
  type FootwearGender,
} from "@/lib/footwearSizing";
import { useFilamentSelection } from "@/components/products/FilamentSelection";
import ShareProductButton from "@/components/products/ShareProductButton";
import SizeGuideDialog from "@/components/products/SizeGuideDialog";
import { shouldShowMobileStickyAtc } from "@/lib/pdpMobileStickyAtc";
import {
  FILAMENT_BULK_PRICE_CENTS,
  FILAMENT_BULK_QTY_THRESHOLD,
  FILAMENT_PRICE_CENTS,
  filamentUnitPriceCents,
  isFilamentProductSlug,
} from "@/lib/filament";
import { SPORT_CLOGS_SIZE_NOTE } from "@/lib/sizeGuide";

interface VariantProps {
  id: string;
  color: string;
  stock: number;
  sku: string;
  priceCents: number | null;
}

type FulfillmentOption = {
  id: string;
  label: string;
  priceCents: number;
  description?: string;
};

type CarryStyleOption = {
  id: string;
  label: string;
  description: string;
  image: string;
};

type FlavorOption = {
  id: string;
  label: string;
  description?: string;
};

type FilamentMaterialOption = {
  id: string;
  label: string;
  colors: { id: string; label: string; swatch: string; note?: string }[];
};

export type AddToCartProps = {
  variants: VariantProps[];
  primaryColors: string[];
  secondaryColors?: string[];
  sizes: string[];
  /** Used when variant.priceCents is null (same price for all colors). */
  productPriceCents?: number;
  productName?: string;
  /** Used for Instagram share captions — never includes price. */
  productDescription?: string;
  coverImage?: string;
  /** When set, the cart thumbnail follows the selected primary color. */
  coverImagesByColor?: Record<string, string>;
  productSlug?: string;
  onPrimaryColorChange?: (color: string | undefined) => void;
  secondaryLabel?: string;
  promoHint?: { code: string; promoPrice: number };
  fulfillmentOptions?: FulfillmentOption[];
  defaultGender?: "men" | "women" | "kids";
  requireStudentName?: boolean;
  /** Skip footwear size/gender UI (e.g. accessories with One Size). */
  hideSizeSelector?: boolean;
  /** Skip the color picker (digital files). The first color stays selected. */
  hideColorSelector?: boolean;
  /** Crossed-out price shown beside the sale price on the product page. */
  compareAtCents?: number;
  /**
   * Filament only: material (TPU 90A / TPU Air) plus the colors that material
   * actually ships in. Variant color is `${materialId}:${colorId}`.
   */
  filamentMaterials?: FilamentMaterialOption[];
  /** Use the product `sizes` list directly (apparel XS–XXL) instead of footwear gender sizes. */
  useCatalogSizes?: boolean;
  /** Zellerfeld-style square size buttons (apparel PDPs) without flipping footwear buy-box logic. */
  useSquareSizeButtons?: boolean;
  /** Replace size UI with carry-style options (OWB / IWB). */
  carryStyles?: CarryStyleOption[];
  selectedCarryStyleId?: string;
  onCarryStyleChange?: (id: string) => void;
  /** Replace color swatches with flavor choices (e.g. trail mix). */
  flavorOptions?: FlavorOption[];
  /** Label above flavor/style options. Defaults to "Flavor". */
  flavorLabel?: string;
  soldOut?: boolean;
  /** Label when soldOut (e.g. "Sold Out"). Defaults to "Sold Out". */
  soldOutLabel?: string;
  /** Hide the PDP price (e.g. Coming soon with price not yet decided). */
  hidePrice?: boolean;
  /**
   * Coming-soon waitlist: customer can configure + pay now; we ship later.
   * Distinct from soldOut (which blocks purchase).
   */
  preOrder?: boolean;
  /**
   * Colors that stay listed but cannot be purchased, including on pre-order
   * items (variant stock 0 is not enough — pre-order otherwise allows them).
   */
  unavailableColors?: string[];
  /**
   * Let shoppers select a zero-stock color to preview gallery photos
   * without enabling Add to cart.
   */
  allowOutOfStockColorPreview?: boolean;
  /** Sizes that stay listed but cannot be purchased. */
  unavailableSizes?: string[];
  /** Per-size unit prices (e.g. oversized tee). Missing sizes use productPriceCents. */
  sizePriceCents?: Record<string, number>;
};

const FOOTWEAR_GENDER_OPTIONS: { id: FootwearGender; label: string }[] = [
  { id: "men", label: "Men's" },
  { id: "women", label: "Women's" },
  { id: "kids", label: "Kids'" },
];

interface CartItem {
  id: string;
  productName?: string;
  image?: string;
  variantId: string;
  quantity: number;
  priceCents: number;
  variant: { name: string };
  attributes?: { color?: string; size?: string; fulfillment?: string; gender?: string };
  productSlug?: string;
  studentName?: string;
  message?: string;
  /** Pay-now waitlist item — ships when the product arrives. */
  isPreOrder?: boolean;
}

interface CartData {
  items: CartItem[];
  discountCode?: string | null;
}

function FilamentPickers({
  materials,
  selectedKey,
  onMaterial,
  onColor,
  priceFor,
  available,
  hideMaterial = false,
}: {
  materials: FilamentMaterialOption[];
  selectedKey: string | undefined;
  onMaterial: (materialId: string) => void;
  onColor: (colorId: string) => void;
  priceFor: (key: string) => number | null;
  available: (key: string) => boolean;
  hideMaterial?: boolean;
}) {
  const [materialId, colorId] = (selectedKey || "").split(":");
  const material = materials.find((item) => item.id === materialId) ?? materials[0];
  if (!material) return null;

  return (
    <>
      {hideMaterial ? null : (
      <div className="grid gap-2">
        <label className="text-sm text-neutral-700">Material</label>
        <div className="flex flex-wrap gap-2">
          {materials.map((item) => {
            const selected = item.id === material.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onMaterial(item.id)}
                className={`rounded-[2px] px-4 py-2 text-sm ring-1 transition ${
                  selected
                    ? "bg-black text-white ring-black"
                    : "bg-white text-neutral-900 ring-black/10 hover:bg-black/5"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>
      )}
      <div className="grid gap-2">
        <label className="text-sm text-neutral-700">Color</label>
        <div className="flex flex-wrap gap-2">
          {material.colors.map((color) => {
            const key = `${material.id}:${color.id}`;
            const selected = color.id === colorId && material.id === materialId;
            const inStock = available(key);
            const cents = priceFor(key);
            return (
              <button
                key={key}
                type="button"
                onClick={() => onColor(color.id)}
                className={`flex items-center rounded-[2px] px-2 py-2 text-sm ring-1 transition ${
                  selected
                    ? "bg-black text-white ring-black"
                    : inStock
                      ? "bg-white text-neutral-900 ring-black/10 hover:bg-black/5"
                      : "bg-neutral-50 text-neutral-400 ring-neutral-200 hover:bg-neutral-100"
                }`}
              >
                <span
                  className={`mr-2 inline-block h-4 w-4 flex-shrink-0 rounded-full border ${
                    selected ? "border-white" : "border-black/20"
                  }`}
                  style={{ backgroundColor: color.swatch }}
                />
                <span>{color.label}</span>
                {typeof cents === "number" ? (
                  <span className={`ml-2 text-xs tabular-nums ${selected ? "text-white/80" : "text-neutral-500"}`}>
                    {formatCentsAsCurrency(cents)}
                  </span>
                ) : null}
                {color.note ? (
                  <span className={`ml-2 text-[11px] font-semibold uppercase tracking-wide ${selected ? "text-emerald-200" : "text-emerald-700"}`}>
                    {color.note}
                  </span>
                ) : null}
                {!inStock ? (
                  <span className={`ml-2 text-[11px] font-semibold uppercase tracking-wide ${selected ? "text-white/70" : "text-neutral-400"}`}>
                    Sold out
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
}

export default function AddToCart({ 
  variants, 
  primaryColors, 
  secondaryColors = [], 
  sizes, 
  productPriceCents,
  productName,
  productDescription,
  coverImage,
  coverImagesByColor,
  productSlug,
  onPrimaryColorChange,
  secondaryLabel,
  fulfillmentOptions = [],
  defaultGender = "men",
  requireStudentName = false,
  hideSizeSelector = false,
  hideColorSelector = false,
  compareAtCents,
  filamentMaterials = [],
  useCatalogSizes = false,
  useSquareSizeButtons = false,
  carryStyles = [],
  selectedCarryStyleId,
  onCarryStyleChange,
  flavorOptions = [],
  flavorLabel = "Flavor",
  soldOut = false,
  soldOutLabel = "Sold Out",
  hidePrice = false,
  preOrder = false,
  unavailableColors = [],
  unavailableSizes = [],
  allowOutOfStockColorPreview = false,
  sizePriceCents = {},
}: AddToCartProps) {
  const hasSecondaryColors = secondaryColors.length > 0;
  const hasFulfillmentOptions = fulfillmentOptions.length > 0;
  const hasCarryStyles = carryStyles.length > 0;
  const hasFlavorOptions = flavorOptions.length > 0;
  const hasFilamentMaterials = filamentMaterials.length > 0;
  const isFootwearBuyBox =
    !hideSizeSelector &&
    !useCatalogSizes &&
    !hasCarryStyles &&
    !hasFlavorOptions &&
    !hasFilamentMaterials;
  const useSquareSizes = isFootwearBuyBox || useSquareSizeButtons || useCatalogSizes;
  /** Apparel + footwear + catalog / filament / trail-mix: crisp Zellerfeld squares. */
  const useApparelSquares =
    useSquareSizeButtons ||
    isFootwearBuyBox ||
    useCatalogSizes ||
    hasFilamentMaterials ||
    hasFlavorOptions;
  const inlineAtcRef = useRef<HTMLDivElement>(null);
  const [stickyAtcVisible, setStickyAtcVisible] = useState(false);
  const oneSizeLabel = sizes[0] || "One Size";
  const catalogSizes = useMemo(
    () => (sizes.length > 0 ? sizes : ["S", "M", "L", "XL"]),
    [sizes]
  );
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(false);
  const [added, setAdded] = useState(false);

  const searchParams = useSearchParams();
  const filamentPageSelection = useFilamentSelection();

  const [selectedPrimary, setSelectedPrimary] = useState<string | undefined>(
    () => {
      // Showroom deep-links use ?color=; older spotlights used ?primary= for body color.
      const fromQuery =
        searchParams.get("color") || searchParams.get("primary");
      if (
        fromQuery &&
        primaryColors.includes(fromQuery.toLowerCase()) &&
        !unavailableColors.includes(fromQuery.toLowerCase())
      ) {
        return fromQuery.toLowerCase();
      }
      // Prefer first in-stock color (matches display order: available first)
      const firstAvailable = primaryColors.find((color) => {
        if (unavailableColors.includes(color)) return false;
        if (soldOut || preOrder) return true;
        const variant = variants.find((v) => v.color === color);
        const stock = variant ? variant.stock : 999;
        return stock > 0;
      });
      return firstAvailable ?? primaryColors[0];
    }
  );

  const [selectedSecondary, setSelectedSecondary] = useState<string | undefined>(
    () => {
      if (!hasSecondaryColors) return undefined;
      const secondaryParam = searchParams.get('secondary');
      if (secondaryParam && secondaryColors.includes(secondaryParam.toLowerCase())) {
        return secondaryParam.toLowerCase();
      }
      return secondaryColors[0];
    }
  );

  const [selectedFulfillment, setSelectedFulfillment] = useState<string>(
    () => fulfillmentOptions[0]?.id ?? "shipping"
  );

  const [gender, setGender] = useState<FootwearGender>(() => {
    return parseFootwearGender(searchParams.get("gender")) ?? defaultGender;
  });

  const [selectedSize, setSelectedSize] = useState<string | undefined>(() => {
    if (hasCarryStyles) {
      const sizeParam = searchParams.get("size");
      if (sizeParam && carryStyles.some((style) => style.id === sizeParam)) {
        return sizeParam;
      }
      return selectedCarryStyleId || carryStyles[0]?.id || oneSizeLabel;
    }
    if (hideSizeSelector) return oneSizeLabel;
    const sizeParam = searchParams.get("size");
    if (useCatalogSizes) {
      const firstAvailableSize =
        (catalogSizes.includes("M") && !unavailableSizes.includes("M") ? "M" : undefined) ??
        catalogSizes.find((size) => !unavailableSizes.includes(size)) ??
        catalogSizes[0];
      if (sizeParam && catalogSizes.includes(sizeParam) && !unavailableSizes.includes(sizeParam)) {
        return sizeParam;
      }
      return firstAvailableSize;
    }
    const initialGender = parseFootwearGender(searchParams.get("gender")) ?? defaultGender;
    const initialSizes = sizesForFootwearGender(initialGender);
    if (sizeParam && initialSizes.includes(sizeParam)) {
      return sizeParam;
    }
    return initialSizes[0];
  });

  const previewOutOfStockColors =
    allowOutOfStockColorPreview || productSlug === "slip-ons";

  const activeCarryStyleId = selectedCarryStyleId || selectedSize;
  const resolvedCoverImage =
    (selectedPrimary && coverImagesByColor?.[selectedPrimary]) ||
    (productSlug === "slip-ons" ? slipOnsHeroForColor(selectedPrimary) : undefined) ||
    carryStyles.find((style) => style.id === activeCarryStyleId)?.image ||
    coverImage;

  const [studentName, setStudentName] = useState("");
  const normalizedStudentName = requireStudentName ? normalizeStudentName(studentName) : null;

  // Get stock for a primary color
  const getStockForPrimary = (color: string) => {
    const variant = variants.find(v => v.color === color);
    return variant ? variant.stock : 999;
  };

  // Check if primary is available
  const isPrimaryAvailable = (color: string) => {
    if (unavailableColors.includes(color)) return false;
    // Coming soon / sold-out catalog items stay browsable like regular products.
    // Pre-order items also stay selectable even though variant stock is 0.
    if (soldOut || preOrder) return true;
    const stock = getStockForPrimary(color);
    return stock > 0;
  };

  const isSizeAvailable = (size: string) => !unavailableSizes.includes(size);

  // Available colors first; out-of-stock colors at the bottom
  const sortedPrimaryColors = useMemo(() => {
    const rank = (color: string) => {
      if (unavailableColors.includes(color)) return 1;
      if (soldOut || preOrder) return 0;
      const variant = variants.find((v) => v.color === color);
      const stock = variant ? variant.stock : 999;
      return stock > 0 ? 0 : 1;
    };
    return [...primaryColors].sort((a, b) => rank(a) - rank(b));
  }, [primaryColors, variants, soldOut, preOrder, unavailableColors]);

  const sortedFlavorOptions = useMemo(() => {
    const rank = (color: string) => {
      if (soldOut || preOrder) return 0;
      const variant = variants.find((v) => v.color === color);
      const stock = variant ? variant.stock : 999;
      return stock > 0 ? 0 : 1;
    };
    return [...flavorOptions].sort((a, b) => rank(a.id) - rank(b.id));
  }, [flavorOptions, variants, soldOut, preOrder]);

  const selectedVariant = useMemo(() => {
    if (!selectedPrimary) return null;
    return variants.find(v => v.color === selectedPrimary);
  }, [variants, selectedPrimary]);

  const selectedFulfillmentOption = useMemo(
    () => fulfillmentOptions.find((o) => o.id === selectedFulfillment) ?? fulfillmentOptions[0],
    [fulfillmentOptions, selectedFulfillment]
  );

  const apparelOffer = getApparelSizeOffer(productSlug, selectedSize, selectedPrimary);
  const sizeUnitPrice =
    selectedSize && typeof sizePriceCents[selectedSize] === "number"
      ? sizePriceCents[selectedSize]
      : undefined;
  const isFilament = isFilamentProductSlug(productSlug) || hasFilamentMaterials;
  const priceCents = isFilament
    ? filamentUnitPriceCents(quantity)
    : apparelOffer
      ? apparelOffer.priceCents
      : hasFulfillmentOptions
        ? (selectedFulfillmentOption?.priceCents ?? productPriceCents ?? RECOVERY_AIR_SLIDES_PRICE_CENTS)
        : (sizeUnitPrice ?? selectedVariant?.priceCents ?? productPriceCents ?? RECOVERY_AIR_SLIDES_PRICE_CENTS);
  const hasSizePrices = Object.keys(sizePriceCents).length > 0;
  const totalCents = priceCents * quantity;
  const formattedTotal = formatCentsAsCurrency(totalCents);

  // Disable add if no selections or primary out of stock (pre-orders stay allowed)
  const canAdd =
    !soldOut &&
    selectedPrimary &&
    (selectedSecondary || !hasSecondaryColors) &&
    selectedSize &&
    isPrimaryAvailable(selectedPrimary) &&
    isSizeAvailable(selectedSize) &&
    (!requireStudentName || Boolean(normalizedStudentName));

  // Get display sizes based on gender (boots never go above Men's 13).
  const displaySizes = useMemo(
    () =>
      useCatalogSizes
        ? catalogSizes
        : [...sizesForFootwearProduct(productSlug, gender)],
    [useCatalogSizes, catalogSizes, gender, productSlug]
  );

  const sizeConversionHint =
    !useCatalogSizes && !hideSizeSelector && !hasCarryStyles
      ? footwearSizeConversionHint(selectedSize, gender)
      : "";

  // Remember last footwear gender across PDPs (URL ?gender= still wins on first paint).
  useEffect(() => {
    if (hideSizeSelector || hasCarryStyles || useCatalogSizes) return;
    if (parseFootwearGender(searchParams.get("gender"))) return;
    const stored = readStoredFootwearGender();
    if (stored && stored !== gender) {
      setGender(stored);
      setSelectedSize(resolveSizeAfterGenderChange(stored, selectedSize, unavailableSizes));
    }
    // Intentionally once on mount for hydration from localStorage.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function selectFootwearGender(next: FootwearGender) {
    if (next === gender) return;
    setGender(next);
    writeStoredFootwearGender(next);
    setSelectedSize(resolveSizeAfterGenderChange(next, selectedSize, unavailableSizes));
  }

  // Keep controlled carry-style selection in sync with the parent gallery.
  useEffect(() => {
    if (!hasCarryStyles) return;
    if (selectedCarryStyleId && selectedCarryStyleId !== selectedSize) {
      setSelectedSize(selectedCarryStyleId);
    }
  }, [hasCarryStyles, selectedCarryStyleId, selectedSize]);

  // Keep selected size valid if the unavailable list changes.
  useEffect(() => {
    if (hideSizeSelector || hasCarryStyles || useCatalogSizes) return;
    if (selectedSize && unavailableSizes.includes(selectedSize)) {
      setSelectedSize(resolveSizeAfterGenderChange(gender, selectedSize, unavailableSizes));
    }
  }, [
    gender,
    selectedSize,
    hideSizeSelector,
    hasCarryStyles,
    useCatalogSizes,
    unavailableSizes,
  ]);

  // Reset added if selections change
  useEffect(() => {
    setAdded(false);
  }, [selectedPrimary, selectedSecondary, selectedSize, gender, selectedFulfillment, studentName]);

  const colorTrackedRef = useRef(false);
  const sizeTrackedRef = useRef(false);

  useEffect(() => {
    if (!productSlug || !selectedPrimary) return;
    if (!colorTrackedRef.current) {
      colorTrackedRef.current = true;
      return;
    }
    trackColorSelected(productSlug, selectedPrimary);
  }, [productSlug, selectedPrimary]);

  useEffect(() => {
    if (!productSlug || !selectedSize) return;
    if (!sizeTrackedRef.current) {
      sizeTrackedRef.current = true;
      return;
    }
    trackSizeSelected(productSlug, selectedSize);
  }, [productSlug, selectedSize]);

  useEffect(() => {
    // Hidden color chips (Celtic Mist scent names, STL shoe picks, etc.) are
    // not footwear colorways — don't push them into the gallery recolor path.
    if (hideColorSelector) return;
    onPrimaryColorChange?.(selectedPrimary);
  }, [selectedPrimary, onPrimaryColorChange, hideColorSelector]);

  // Mobile sticky ATC: reveal after the inline ATC scrolls above the fold;
  // hide when <footer> enters the viewport. Do NOT gate on FAQ — FAQ uses
  // mobile bottom padding / scroll-margin so rows stay clear of the bar.
  useEffect(() => {
    if (!isFootwearBuyBox) {
      setStickyAtcVisible(false);
      return;
    }
    const node = inlineAtcRef.current;
    if (!node) return;

    let footerInView = false;
    const footer = document.querySelector("footer");

    const syncSticky = () => {
      const rect = node.getBoundingClientRect();
      setStickyAtcVisible(
        shouldShowMobileStickyAtc({
          inlineAtcBottom: rect.bottom,
          footerInView,
        }),
      );
    };

    syncSticky();
    window.addEventListener("scroll", syncSticky, { passive: true });
    window.addEventListener("resize", syncSticky);

    const observers: IntersectionObserver[] = [];

    if (typeof IntersectionObserver !== "undefined") {
      const inlineIo = new IntersectionObserver(() => syncSticky(), {
        root: null,
        threshold: [0, 1],
        rootMargin: "0px",
      });
      inlineIo.observe(node);
      observers.push(inlineIo);

      if (footer) {
        const footerIo = new IntersectionObserver(
          (entries) => {
            footerInView = entries.some((entry) => entry.isIntersecting);
            syncSticky();
          },
          { root: null, threshold: 0, rootMargin: "0px" },
        );
        footerIo.observe(footer);
        observers.push(footerIo);
      }
    }

    return () => {
      window.removeEventListener("scroll", syncSticky);
      window.removeEventListener("resize", syncSticky);
      observers.forEach((io) => io.disconnect());
    };
  }, [isFootwearBuyBox]);

  useEffect(() => {
    const next = filamentPageSelection?.key;
    if (!next || next === selectedPrimary) return;
    setSelectedPrimary(next);
  }, [filamentPageSelection?.key, selectedPrimary]);

  function filamentKey(materialId: string, colorId: string) {
    return `${materialId}:${colorId}`;
  }

  function filamentChoiceLabel(key: string) {
    const [materialId, colorId] = key.split(":");
    const material = filamentMaterials.find((item) => item.id === materialId);
    const color = material?.colors.find((item) => item.id === colorId);
    if (!material || !color) return key;
    return `${material.label} · ${color.label}`;
  }

  function selectFilamentMaterial(materialId: string) {
    const material = filamentMaterials.find((item) => item.id === materialId);
    if (!material) return;
    const currentColor = (selectedPrimary || "").split(":")[1];
    const color =
      material.colors.find((item) => item.id === currentColor) ?? material.colors[0];
    const next = filamentKey(material.id, color.id);
    setSelectedPrimary(next);
    filamentPageSelection?.setKey(next);
  }

  function selectFilamentColor(colorId: string) {
    const materialId = (selectedPrimary || "").split(":")[0] || filamentMaterials[0]?.id;
    if (!materialId) return;
    const next = filamentKey(materialId, colorId);
    setSelectedPrimary(next);
    filamentPageSelection?.setKey(next);
  }

  function selectCarryStyle(id: string) {
    setSelectedSize(id);
    onCarryStyleChange?.(id);
  }

  // Human-readable color names for hex values / footwear body colors
  const colorDisplayName = (color: string) => {
    const names: Record<string, string> = {
      "#007FFF": "Azure Blue",
      "#007fff": "Azure Blue",
      "#C6FF00": "Alien Green",
      "#c6ff00": "Alien Green",
      "#39FF14": "Alien Green",
      "#39ff14": "Alien Green",
      "#26a83e": "Alien Green",
      "#26A83E": "Alien Green",
      "#39C94A": "Alien Green",
      "#39c94a": "Alien Green",
      "#C0EA57": "Alien Green",
      "#c0ea57": "Alien Green",
      "#B2ED6F": "Alien Green",
      "#b2ed6f": "Alien Green",
      "wild-berry": "Wild Berry",
      "super-protein": "Super Protein",
      chocolate: "Chocolate",
      green: "Alien Green",
      bisque: "Bisque",
      tan: "Bisque",
      grey: "Grey",
      gray: "Grey",
    };
    return names[color] || names[color.toLowerCase()] || color.charAt(0).toUpperCase() + color.slice(1);
  };

  const colorSwatch = (color: string, lace = false) => {
    const map: Record<string, string> = {
      grey: "#a2a4aa",
      gray: "#a2a4aa",
      bisque: "#d6b698",
      tan: "#d6b698",
      pink: "#d67aa0",
      orange: "#cc763a",
      green: lace ? "#4a7c59" : "#26a83e",
      red: "#b83c3c",
      black: "#1a1a1c",
      white: "#f3f1ee",
    };
    return map[color.toLowerCase()] ?? color;
  };

  function add() {
    if (!canAdd) return;

    setLoading(true);
    setAdded(false);

    try {
      // Load full cart from localStorage
      const cartDataStr = localStorage.getItem("cart");
      let fullCart: CartData;
      if (cartDataStr) {
        const parsed = JSON.parse(cartDataStr);
        if (Array.isArray(parsed)) {
          // Legacy array format, migrate
          fullCart = { items: parsed.map((item: unknown) => ({ 
            ...(item as CartItem), 
            message: '' 
          })), discountCode: null };
        } else {
          fullCart = parsed as CartData;
        }
      } else {
        fullCart = { items: [], discountCode: null };
      }

      const cart = fullCart.items;

      if (!selectedVariant) {
        throw new Error("Variant not found");
      }

      // Check if item already exists (match variantId + attributes)
      const existingItemIndex = cart.findIndex(item => 
        item.variantId === selectedVariant.id && 
        Boolean(item.isPreOrder) === Boolean(preOrder) &&
        (hasSecondaryColors ? item.attributes?.color === selectedSecondary : !item.attributes?.color) && 
        item.attributes?.size === selectedSize &&
        ((hideSizeSelector || hasCarryStyles || useCatalogSizes) ? true : item.attributes?.gender === gender) &&
        (hasFulfillmentOptions ? item.attributes?.fulfillment === selectedFulfillment : !item.attributes?.fulfillment) &&
        (requireStudentName ? item.studentName === normalizedStudentName : !item.studentName)
      );

      if (existingItemIndex >= 0) {
        // Update existing
        const existingItem = cart[existingItemIndex];
        const nextQty = existingItem.quantity + quantity;
        const nextUnit = isFilament ? filamentUnitPriceCents(nextQty) : priceCents;
        cart[existingItemIndex] = { 
          ...existingItem, 
          quantity: nextQty,
          priceCents: nextUnit,
          image: resolvedCoverImage,
          message: existingItem.message || ''
        };
      } else {
        // Add new
        const newItem: CartItem = {
          id: `item-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          productName,
          image: resolvedCoverImage,
          variantId: selectedVariant.id,
          quantity,
          priceCents,
          variant: {
            name:
              hasFilamentMaterials && selectedPrimary
                ? filamentChoiceLabel(selectedPrimary)
                : hasFlavorOptions
                  ? flavorOptions.find((flavor) => flavor.id === selectedPrimary)?.label || selectedPrimary
                  : selectedPrimary,
          },
          attributes: { 
            ...(selectedSecondary && { color: selectedSecondary }), 
            size: selectedSize,
            ...(!hideSizeSelector && !hasCarryStyles && !useCatalogSizes && { gender }),
            ...(hasFulfillmentOptions && { fulfillment: selectedFulfillment }),
          },
          productSlug,
          ...(normalizedStudentName && { studentName: normalizedStudentName }),
          ...(preOrder && { isPreOrder: true }),
          message: ''
        };
        cart.push(newItem);
      }

      // Update full cart and save
      fullCart.items = cart;
      localStorage.setItem("cart", JSON.stringify(fullCart));
      // Dispatch event to update cart count in header
      window.dispatchEvent(new Event('cartUpdated'));
      if (productSlug) {
        trackAddToCart(productSlug, {
          size: selectedSize,
          color: selectedPrimary,
          quantity,
        });
      }
      setAdded(true);
    } catch (error) {
      console.error("Failed to add to cart:", error);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <style>{`
        @keyframes glow {
          0%, 100% {
            box-shadow: 0 0 5px rgba(0, 0, 0, 0.2), 0 0 10px rgba(0, 0, 0, 0.1);
          }
          50% {
            box-shadow: 0 0 20px rgba(0, 0, 0, 0.4), 0 0 30px rgba(0, 0, 0, 0.2);
          }
        }

        @keyframes slideLeftAndShrink {
          0% {
            width: 100%;
            transform: translateX(0);
            background-color: rgb(0, 0, 0);
          }
          50% {
            width: 48px;
            transform: translateX(0);
            background-color: rgb(11, 102, 37);
          }
          100% {
            width: 48px;
            transform: translateX(0);
            background-color: rgb(22, 163, 74);
          }
        }

        @keyframes popInFromRight {
          0% {
            opacity: 0;
            transform: translateX(40px) scale(0.6);
          }
          60% {
            opacity: 1;
            transform: translateX(-3px) scale(1.02);
          }
          100% {
            opacity: 1;
            transform: translateX(0) scale(1);
          }
        }

        @keyframes textQuickFade {
          0% {
            opacity: 0;
          }
          90% {
            opacity: 0;
          }
          100% {
            opacity: 1;
          }
        }

        .glow {
          animation: glow 2s ease-in-out infinite;
        }

        .button-container {
          position: relative;
          min-height: 48px;
          overflow: visible;
        }

        .button-split-wrapper {
          display: flex;
          gap: 8px;
          width: 100%;
        }

        .button-slide-left {
          animation: slideLeftAndShrink 0.55s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
          flex: 0 0 auto;
          min-width: 0;
        }

        .button-slide-left {
          animation: slideLeftAndShrink 0.55s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
          flex: 0 0 auto;
          min-width: 0;
        }

        .button-slide-left > * {
          animation: textQuickFade 0.55s ease-out forwards;
          opacity: 0;
        }

        .button-pop-right {
          animation: popInFromRight 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
          animation-delay: 0.25s;
          opacity: 0;
          flex: 1;
          min-width: 0;
        }
      `}</style>
      <div
        className={
          isFootwearBuyBox
            ? "space-y-3 md:space-y-4 pb-4 md:pb-0"
            : "space-y-4"
        }
      >
        {soldOut && (
          <div className="rounded-[2px] bg-neutral-900 px-4 py-3 text-sm font-semibold text-white">
            {soldOutLabel}
          </div>
        )}
        {preOrder && !soldOut && (
          <div className="rounded-[2px] bg-neutral-900 px-4 py-3 space-y-1">
            <div className="text-sm font-semibold text-white">Pre-order — pay now, ship later</div>
            <p className="text-xs leading-relaxed text-white/75">
              Join the waitlist with a paid reservation. We&apos;ll make and ship your piece when this drop arrives — that could be a day or much longer.
            </p>
          </div>
        )}

        {/* Flavor / style options (trail mix, STL shoes, …) */}
        {hasFlavorOptions ? (
          <div className="grid gap-2">
            <label className="text-sm text-neutral-700">{flavorLabel}</label>
            <div className="grid gap-2">
              {sortedFlavorOptions.map((flavor) => {
                const isSelected = selectedPrimary === flavor.id;
                const available = isPrimaryAvailable(flavor.id);
                return (
                  <button
                    key={flavor.id}
                    type="button"
                    onClick={() => available && setSelectedPrimary(flavor.id)}
                    disabled={!available || soldOut}
                    className={`flex flex-col items-start rounded-[2px] px-4 py-3 text-left ring-1 transition ${
                      isSelected
                        ? "bg-black text-white ring-black"
                        : available
                          ? "bg-white text-neutral-900 ring-black/10 hover:bg-black/5"
                          : "bg-neutral-50 text-neutral-400 ring-neutral-200 cursor-not-allowed"
                    }`}
                  >
                    <span className="text-sm font-semibold tracking-wide">
                      {flavor.label}
                      {!available || soldOut ? ` — ${soldOutLabel}` : ""}
                    </span>
                    {flavor.description && (
                      <span
                        className={`text-xs mt-0.5 ${
                          isSelected && !soldOut && available
                            ? "text-white"
                            : "text-[#111111]"
                        }`}
                      >
                        {flavor.description}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ) : hasFilamentMaterials ? (
          <FilamentPickers
            materials={filamentMaterials}
            selectedKey={selectedPrimary}
            onMaterial={selectFilamentMaterial}
            onColor={selectFilamentColor}
            priceFor={(key) => variants.find((variant) => variant.color === key)?.priceCents ?? null}
            available={isPrimaryAvailable}
            hideMaterial={Boolean(filamentPageSelection)}
          />
        ) : hideColorSelector ? null : (
        /* Primary Color */
        <div className="grid gap-2">
          <label className="text-sm font-medium text-neutral-800">
            {isFootwearBuyBox || useApparelSquares ? "Color" : "Primary Color"}
          </label>
          <div className="flex flex-wrap gap-2">
            {sortedPrimaryColors.map((color) => {
              const isSelected = selectedPrimary === color;
              const available = isPrimaryAvailable(color);
              const canPreview = available || previewOutOfStockColors;
              if (useApparelSquares) {
                return (
                  <button
                    key={`primary-${color}`}
                    type="button"
                    onClick={() => canPreview && setSelectedPrimary(color)}
                    disabled={!canPreview}
                    aria-pressed={isSelected}
                    className={`pdp-color-chip${
                      !available && canPreview ? " opacity-70" : ""
                    }`}
                  >
                    <span
                      className="pdp-color-chip__swatch"
                      style={{ backgroundColor: colorSwatch(color) }}
                      aria-hidden
                    />
                    <span>{colorDisplayName(color)}</span>
                    {!available ? (
                      <span className="text-[10px] font-semibold tracking-wide opacity-70">
                        Sold Out
                      </span>
                    ) : null}
                  </button>
                );
              }
              return (
                <button
                  key={`primary-${color}`}
                  type="button"
                  onClick={() => canPreview && setSelectedPrimary(color)}
                  disabled={!canPreview}
                  aria-pressed={isSelected}
                  className={`flex min-h-12 items-center gap-0 rounded-[2px] px-3 py-2.5 text-sm transition-all leading-none ${
                    isSelected 
                      ? "bg-black text-white ring-2 ring-black ring-offset-2" 
                      : available 
                        ? "ring-black/10 hover:bg-black/5 text-neutral-900" 
                        : canPreview
                          ? "bg-neutral-50 text-neutral-500 ring-neutral-200 hover:bg-neutral-100"
                          : "bg-neutral-50 text-neutral-400 ring-neutral-200 cursor-not-allowed opacity-60"
                  } ring-1`}
                >
                  <span className={`inline-block h-5 w-5 rounded-full mr-2 border flex-shrink-0 ${
                    isSelected ? 'border-white' : 'border-black/20'
                  }`} style={{ backgroundColor: colorSwatch(color) }} />
                  <span className="capitalize">
                    {colorDisplayName(color)}
                  </span>
                  {!available ? (
                    <span className={`ml-2 text-[10px] font-semibold uppercase tracking-wide ${
                      isSelected ? "text-white/70" : "text-neutral-400"
                    }`}>
                      Sold Out
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>
        )}

        {/* Secondary / Lace Color — only shown when product has secondary colors */}
        {hasSecondaryColors && (
          <div className="grid gap-2">
            <label className="text-sm text-neutral-700">{secondaryLabel || "Secondary Color"}</label>
            <div className="flex flex-wrap gap-2">
              {secondaryColors.map((color) => {
                const isSelected = selectedSecondary === color;
                return (
                  <button
                    key={`secondary-${color}`}
                    onClick={() => setSelectedSecondary(color)}
                    className={`flex min-h-12 items-center gap-0 rounded-[2px] px-3 py-2.5 text-sm text-neutral-900 ring-1 transition leading-none ${
                      isSelected 
                        ? "bg-black text-white ring-2 ring-black ring-offset-2" 
                        : "ring-black/10 hover:bg-black/5"
                    }`}
                  >
                    <span className={`inline-block h-5 w-5 rounded-full mr-2 border flex-shrink-0 ${
                      isSelected ? 'border-white' : 'border-black/20'
                    }`} style={{ backgroundColor: colorSwatch(color, true) }} />
                    <span className="capitalize">{color}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Fulfillment (shipping vs pickup) */}
        {hasFulfillmentOptions && (
          <div className="grid gap-2">
            <label className="text-sm text-neutral-700">Delivery</label>
            <div className="flex flex-col gap-2">
              {fulfillmentOptions.map((option) => {
                const isSelected = selectedFulfillment === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setSelectedFulfillment(option.id)}
                    className={`flex flex-col items-start rounded-xl px-4 py-3 text-left ring-1 transition ${
                      isSelected
                        ? "bg-black text-white ring-black"
                        : "bg-white text-neutral-900 ring-black/10 hover:bg-black/5"
                    }`}
                  >
                    <span className="text-sm font-medium">{option.label}</span>
                    {option.description && (
                      <span className={`text-xs mt-0.5 ${isSelected ? "text-white/80" : "text-neutral-500"}`}>
                        {option.description}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Carry style (OWB / IWB) */}
        {hasCarryStyles && (
          <div className="grid gap-2">
            <label className="text-sm text-neutral-700">Glock 43x</label>
            <div className="grid gap-2">
              {carryStyles.map((style) => {
                const isSelected = activeCarryStyleId === style.id;
                return (
                  <button
                    key={style.id}
                    type="button"
                    onClick={() => selectCarryStyle(style.id)}
                    className={`flex flex-col items-start rounded-2xl px-4 py-3 text-left ring-1 transition ${
                      isSelected
                        ? "bg-black text-white ring-black"
                        : "bg-white text-neutral-900 ring-black/10 hover:bg-black/5"
                    }`}
                  >
                    <span className="text-sm font-semibold tracking-wide">{style.label}</span>
                    <span className={`text-xs mt-0.5 ${isSelected ? "text-white/80" : "text-neutral-500"}`}>
                      {style.description}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Size */}
        {!hideSizeSelector && !hasCarryStyles && (
        <div className={isFootwearBuyBox ? "grid gap-2" : "grid gap-3"}>
          {!useCatalogSizes && (
            <div className="grid gap-1.5">
              <span id="footwear-sizing-label" className="text-sm font-medium text-neutral-800">
                Gender
              </span>
              <div
                role="radiogroup"
                aria-labelledby="footwear-sizing-label"
                className="grid grid-cols-3 gap-1 rounded-[2px] bg-neutral-100 p-1 ring-1 ring-black/5"
              >
                {FOOTWEAR_GENDER_OPTIONS.map((option) => {
                  const selected = gender === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      aria-pressed={selected}
                      onClick={() => selectFootwearGender(option.id)}
                      className={`min-h-12 rounded-[2px] px-3 py-2.5 text-sm font-medium tracking-wide transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2 ${
                        selected
                          ? "bg-white text-neutral-950 shadow-sm ring-1 ring-black/10"
                          : "text-neutral-600 hover:text-neutral-900"
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="grid gap-1.5">
            <div className="flex items-center justify-between gap-3">
              <label className="text-sm font-medium text-neutral-800">
                {useCatalogSizes
                  ? "Size"
                  : gender === "women"
                    ? "Women's size"
                    : gender === "kids"
                      ? "Kids' size"
                      : "Men's size"}
              </label>
              {!useCatalogSizes ? (
                <SizeGuideDialog
                  productNote={
                    productSlug === "slip-ons" ? SPORT_CLOGS_SIZE_NOTE : null
                  }
                />
              ) : null}
            </div>
            <div
              className={
                useSquareSizes ? "pdp-size-grid" : "flex flex-wrap gap-2"
              }
            >
              {displaySizes.map((displaySize) => {
                const isSelected = selectedSize === displaySize;
                const available = isSizeAvailable(displaySize);
                const sizedOffer = getApparelSizeOffer(productSlug, displaySize, selectedPrimary);
                const sizePrice = sizedOffer?.priceCents ?? sizePriceCents[displaySize];
                const sizePriceLabel =
                  hasSizePrices && typeof sizePrice === "number"
                    ? formatCentsAsCurrency(sizePrice)
                    : null;
                const genderPrefix =
                  useCatalogSizes
                    ? ""
                    : gender === "women"
                      ? "Women's "
                      : gender === "kids"
                        ? "Kids' "
                        : "Men's ";
                return (
                  <button
                    key={`size-${displaySize}-${useCatalogSizes ? "catalog" : gender}`}
                    type="button"
                    onClick={() => {
                      if (!available) return;
                      setSelectedSize(displaySize);
                    }}
                    disabled={!available}
                    title={
                      available
                        ? sizePriceLabel
                          ? `${genderPrefix}${displaySize} — ${sizePriceLabel}`
                          : `${genderPrefix}${displaySize}`
                        : `${genderPrefix}${displaySize} — Out of Stock`
                    }
                    aria-label={
                      available
                        ? sizePriceLabel
                          ? `${genderPrefix}${displaySize}, ${sizePriceLabel}`
                          : `${genderPrefix}${displaySize}`
                        : `${genderPrefix}${displaySize} out of stock`
                    }
                    aria-pressed={isSelected}
                    className={
                      useSquareSizes
                        ? "pdp-size-btn focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2"
                        : `rounded-[2px] ${
                            sizePriceLabel ? "h-12 min-w-12 px-2.5 py-1" : "h-10 min-w-10 px-2"
                          } text-sm ring-1 transition flex flex-col items-center justify-center leading-tight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2 ${
                            isSelected
                              ? "bg-black text-white ring-2 ring-black ring-offset-2"
                              : available
                                ? "text-neutral-900 ring-black/10 hover:bg-black/5"
                                : "bg-neutral-50 text-neutral-400 ring-neutral-200 cursor-not-allowed opacity-60 line-through"
                          }`
                    }
                  >
                    <span>{displaySize}</span>
                    {sizePriceLabel ? (
                      <span
                        className={
                          useSquareSizes
                            ? "pdp-size-btn__price"
                            : `text-[10px] tabular-nums ${isSelected ? "text-white/80" : "text-neutral-500"}`
                        }
                      >
                        {sizePriceLabel}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
            {sizeConversionHint ? (
              <p className="text-xs text-neutral-500" aria-live="polite">
                {sizeConversionHint}
              </p>
            ) : null}
            {!useCatalogSizes && productSlug === "slip-ons" ? (
              <p className="text-xs text-neutral-600 leading-relaxed">
                {SPORT_CLOGS_SIZE_NOTE}
              </p>
            ) : null}
          </div>
        </div>
        )}

        {requireStudentName && (
          <div className="grid gap-2">
            <label htmlFor="student-name" className="text-sm text-neutral-700">
              Student name <span className="text-red-600">*</span>
            </label>
            <input
              id="student-name"
              type="text"
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              placeholder="Enter the student's full name"
              autoComplete="name"
              maxLength={80}
              className="w-full rounded-xl border border-black/10 px-4 py-3 text-sm text-neutral-900 focus:outline-none focus:ring-2 focus:ring-black/10"
            />
            <p className="text-xs text-neutral-500">
              Student name for this custom pair.
            </p>
          </div>
        )}

        {apparelOffer || (typeof compareAtCents === "number" && compareAtCents > priceCents) ? (
          <SalePrice
            priceCents={priceCents}
            compareAtCents={apparelOffer?.compareAtCents ?? compareAtCents}
            percentOff={apparelOffer?.percentOff}
            quantity={quantity}
          />
        ) : null}
        {isFilament ? (
          <p className="text-xs text-neutral-500">
            {formatCentsAsCurrency(FILAMENT_PRICE_CENTS)} per spool
            {quantity > FILAMENT_BULK_QTY_THRESHOLD
              ? ` — bulk rate ${formatCentsAsCurrency(FILAMENT_BULK_PRICE_CENTS)} each (more than ${FILAMENT_BULK_QTY_THRESHOLD} spools).`
              : ` · Order more than ${FILAMENT_BULK_QTY_THRESHOLD} for ${formatCentsAsCurrency(FILAMENT_BULK_PRICE_CENTS)} each.`}
          </p>
        ) : null}
        <div
          ref={inlineAtcRef}
          className="flex items-center gap-3"
        >
          <input
            type="number"
            min={1}
            value={quantity}
            onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
            className={
              useApparelSquares
                ? "pdp-qty-input text-sm"
                : "pdp-qty-input w-20 h-[48px] rounded-[2px] border border-[#e5e5e5] px-3 py-2 text-sm"
            }
          />
          {!hidePrice &&
          !apparelOffer &&
          !(typeof compareAtCents === "number" && compareAtCents > priceCents) ? (
            <div className="flex items-center">
              <span className={SHOP_PRICE_CLASS}>{formattedTotal}</span>
            </div>
          ) : null}
          <div className="button-container flex-1">
            {added ? (
              <div className="button-split-wrapper">
                <button 
                  disabled
                  aria-label="Added to cart"
                  className={`button-slide-left h-[52px] w-[52px] bg-green-600 text-white flex items-center justify-center ${
                    useApparelSquares ? "rounded-[2px]" : "rounded-[2px] h-[48px] w-[48px]"
                  }`}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </button>
                <Link
                  href="/cart"
                  className={`button-pop-right px-6 py-3 text-sm font-medium h-[52px] flex-1 bg-black text-white hover:bg-neutral-800 flex items-center justify-center transition-colors ${
                    useApparelSquares
                      ? "rounded-[2px] font-bold uppercase tracking-[0.14em] text-[0.72rem]"
                      : "rounded-[2px] h-[48px]"
                  }`}
                >
                  View Cart
                </Link>
              </div>
            ) : (
              <button 
                onClick={add} 
                disabled={loading || !canAdd} 
                className={
                  useApparelSquares
                    ? `pdp-atc-btn bg-black text-white ${
                        loading || !canAdd ? "opacity-70" : ""
                      }`
                    : `rounded-[2px] px-6 py-3 text-sm font-medium h-[48px] w-full transition-all duration-300 ease-out ${
                        loading || !canAdd
                          ? "bg-neutral-300 text-neutral-500 cursor-not-allowed" 
                          : "bg-black text-white hover:bg-neutral-800"
                      } flex items-center justify-center gap-2`
                }
              >
                {loading
                  ? "Adding…"
                  : soldOut
                    ? soldOutLabel
                    : preOrder
                      ? "Pre-order — Pay now"
                      : "Add to Cart"}
              </button>
            )}
          </div>
        </div>
        <ShareProductButton
          productName={productName}
          productSlug={productSlug}
          productDescription={productDescription}
          imageUrl={resolvedCoverImage}
        />
      </div>
      {isFootwearBuyBox &&
      stickyAtcVisible &&
      typeof document !== "undefined"
        ? createPortal(
            <div
              className="pdp-mobile-sticky-atc fixed inset-x-0 bottom-0 z-[70] m-0 border-t border-neutral-200 bg-white pb-[env(safe-area-inset-bottom,0px)] md:hidden"
              data-pdp-mobile-sticky-atc=""
            >
              <div className="flex h-14 w-full items-center gap-3 px-4">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium text-neutral-600">
                    {selectedPrimary
                      ? colorDisplayName(selectedPrimary)
                      : "Color"}
                    {selectedSize ? ` · ${selectedSize}` : ""}
                  </p>
                  <p className="text-base font-bold tabular-nums text-neutral-900">
                    {formattedTotal}
                  </p>
                </div>
                {added ? (
                  <Link
                    href="/cart"
                    className="inline-flex h-11 min-w-[9rem] shrink-0 items-center justify-center rounded-[2px] bg-neutral-900 px-5 text-sm font-semibold uppercase tracking-[0.12em] text-white"
                  >
                    View Cart
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={add}
                    disabled={loading || !canAdd}
                    className={`inline-flex h-11 min-w-[9rem] shrink-0 items-center justify-center rounded-[2px] px-5 text-sm font-semibold uppercase tracking-[0.12em] ${
                      loading || !canAdd
                        ? "bg-neutral-200 text-neutral-400"
                        : "bg-neutral-900 text-white"
                    }`}
                  >
                    {loading
                      ? "Adding…"
                      : soldOut
                        ? soldOutLabel
                        : preOrder
                          ? "Pre-order"
                          : "Add to Cart"}
                  </button>
                )}
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}


