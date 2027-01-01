import {
  filamentUnitPriceCents,
  isFilamentProductSlug,
} from "@/lib/filament";
import {
  celticMistUnitPriceCents,
  isCelticMistSlug,
} from "@/lib/celticMist";
import {
  isDigitalProductSlug,
  STL_FILES_PRICE_CENTS,
} from "@/lib/stlFiles";

export const APPAREL_SIZES = ["XS", "S", "M", "L", "XL", "XXL"] as const;
export const APPAREL_ONE_SIZE = ["One Size"] as const;

/** Brand-value list prices for live apparel SKUs. */
export const TEE_PRICE_CENTS = 4500; // $45 — Heavyweight Tee
export const HOODIE_PRICE_CENTS = 7500; // $75 — Atelier Hoodie

/**
 * Apparel sub-sections.
 * - `collection`: multi-product listing pages (shirts, sweaters, …) —
 *   add new designs to APPAREL_CATALOG with the matching subcategory.
 * - `standalone`: reserved for future Accessories-only products — never mixed
 *   into clothing collections, and never shown on Engineering `/accessories`.
 */
export type ApparelSubcategoryId =
  | "shirts"
  | "sweaters";

/** Legacy apparel paths that used to list under Accessories (now removed). */
export const LEGACY_APPAREL_ACCESSORY_SUBCATEGORIES = [
  "hats",
  "bottles",
  "accessories",
] as const;

/** Retired clothing sections with no remaining listings. */
export const LEGACY_REMOVED_APPAREL_SUBCATEGORIES = [
  "shorts",
  "joggers",
  "outerwear",
  "sweats",
  "pants",
  "scarves",
  "socks",
] as const;

export type ApparelListingKind = "collection" | "standalone";

export type ApparelSubcategory = {
  id: ApparelSubcategoryId;
  label: string;
  description: string;
  /** collection = multi-product PLP; standalone = Accessories tab products only */
  listing: ApparelListingKind;
};

/** Display order for Apparel hub and nav. */
export const APPAREL_SUBCATEGORIES: ApparelSubcategory[] = [
  {
    id: "shirts",
    label: "Shirts",
    description: "Equip the aura. Oversized tees built to throw on and keep the swag loud.",
    listing: "collection",
  },
  {
    id: "sweaters",
    label: "Sweaters",
    description:
      "Voronyz comfort, not just in the shoes. Generous fit that goes with everything — durable, easy on the body, warm without running hot.",
    listing: "collection",
  },
];

/** Multi-product apparel sub-sections only (excludes standalone accessories). */
export const APPAREL_COLLECTION_SUBCATEGORIES = APPAREL_SUBCATEGORIES.filter(
  (item) => item.listing === "collection",
);

export type ApparelCatalogItem = {
  slug: string;
  subcategory: ApparelSubcategoryId;
  name: string;
  description: string;
  priceCents: number;
  colors: string[];
  /**
   * Colors that stay listed but cannot be purchased (stock 0).
   * Shown as “Out of Stock” even on coming-soon / pre-order items.
   */
  outOfStockColors?: string[];
  sizes: string[];
  /**
   * When set, only these sizes can be purchased. Other `sizes` stay
   * listed as out of stock so shoppers can see what is missing.
   */
  availableSizes?: string[];
  /**
   * Per-size unit price (the amount charged). Omitted sizes use `priceCents`.
   * When `colorPriceCents` is set, this ladder is the base (black) color and
   * other colors keep the same size deltas.
   */
  sizePriceCents?: Record<string, number>;
  /**
   * Medium unit price per color. Omitted colors use `priceCents`.
   * Stacks on `sizePriceCents` so a color upcharge applies at every size.
   */
  colorPriceCents?: Record<string, number>;
  /**
   * Inflated “was” price shown struck through when a size is on advertised sale.
   * Checkout still charges `sizePriceCents` / `priceCents`.
   */
  sizeCompareAtCents?: Record<string, number>;
  /** Primary cover / thumbnail image. */
  image: string;
  /** Full gallery; defaults to `[image]` when omitted. */
  images?: string[];
  /**
   * Per-color gallery (front, then back, …). Selecting a swatch swaps to
   * that color’s shots without changing garment shape or design.
   */
  colorImages?: Record<string, string[]>;
  /**
   * Alias for `colorImages` used by some listings (e.g. white tee mockup).
   */
  imagesByColor?: Record<string, string[]>;
  skuPrefix: string;
  /**
   * Coming-soon items are pre-orderable: customers pay now and join the
   * waitlist; we ship when the product lands (could be days or longer).
   */
  comingSoon: boolean;
};

export function getApparelImages(item: ApparelCatalogItem): string[] {
  if (item.images && item.images.length > 0) return [...item.images];
  return [item.image];
}

/** Gallery for a selected color, falling back to the listing gallery. */
export function getApparelImagesForColor(
  item: ApparelCatalogItem,
  color?: string | null,
): string[] {
  if (color) {
    const key = color.trim().toLowerCase();
    const shots = item.colorImages?.[key] ?? item.imagesByColor?.[key];
    if (shots && shots.length > 0) return [...shots];
  }
  return getApparelImages(item);
}

/**
 * Portrait on-model shots that a centered square crop would clip at the head.
 * Keep the same square frame and pin the photo to the top so the model stays in view.
 */
const APPAREL_COVER_OBJECT_TOP = new Set<string>([]);

/** Tailwind object-position class for apparel photos shown with object-cover. */
export function apparelCoverObjectPositionClass(src: string): string {
  return APPAREL_COVER_OBJECT_TOP.has(src) ? "object-top" : "object-center";
}

/** Gallery view label from apparel asset path — Front / Back for PDP thumbs. */
export function apparelGalleryViewLabel(src: string): "Front" | "Back" | "Studio" {
  const file = src.split("/").pop()?.toLowerCase() ?? "";
  if (/back/.test(file)) return "Back";
  if (/front|logo/.test(file)) return "Front";
  return "Studio";
}

/** Accessible PDP alt for an apparel colorway shot. */
export function apparelImageAlt(
  src: string,
  productName: string,
  color?: string | null,
): string {
  const view = apparelGalleryViewLabel(src);
  const colorLabel = (color || "").trim();
  const colorBit = colorLabel ? ` ${colorLabel}` : "";
  return `Voronyz ${productName}${colorBit} — ${view}`;
}

/** Slugs removed from the live apparel catalog (cleaned up on ensure). */
export const OBSOLETE_APPAREL_SLUGS = [
  "voronyz-technical-pants",
  "voronyz-lounge-sweats",
  "voronyz-lattice-shoe-trees",
  "voronyz-charm-bracelet",
  "voronyz-keychain",
  "voronyz-necklace",
  "voronyz-rc-car-stickers",
  "voronyz-nice-shirt",
  "voronyz-shorts",
  "voronyz-joggers",
  "voronyz-shell-jacket",
  "voronyz-scarf",
  "voronyz-uv-hat",
  "voronyz-water-bottle",
  "voronyz-lock-squirt-bottle",
  "voronyz-performance-socks",
  "voronyz-jewelry-collab",
  "voronyz-drone-parts",
  "voronyz-lace-locks",
  "voronyz-stickers",
  "voronyz-cool-shades",
] as const;

/**
 * Source of truth for apparel products.
 * To add a new design: append an entry with the target subcategory
 * (e.g. `shirts`). Collection subcategories are built for many products each.
 */
export const APPAREL_CATALOG: ApparelCatalogItem[] = [
  // ── Shirts (multi-product) ──────────────────────────────────────────────
  // Oversized first: shirts listing order follows catalog order within the
  // shirts subcategory. Apparel hub listings follow this full-catalog order.
  {
    slug: "voronyz-oversized-tee",
    subcategory: "shirts",
    name: "Heavyweight Tee",
    description: "Built big on purpose — soft, roomy, and easy to wear.",
    priceCents: TEE_PRICE_CENTS,
    colors: ["black", "white", "grey"],
    sizes: [...APPAREL_SIZES],
    image: "/products/apparel/shirt-front-v3.jpg",
    images: [
      "/products/apparel/shirt-front-v3.jpg",
      "/products/apparel/shirt-back-black-voronyz.jpg",
    ],
    imagesByColor: {
      black: [
        "/products/apparel/shirt-front-v3.jpg",
        "/products/apparel/shirt-back-black-voronyz.jpg",
      ],
      white: [
        "/products/apparel/shirt-front-white-v4.jpg",
        "/products/apparel/shirt-back-white-voronyz-v2.jpg",
      ],
      grey: [
        "/products/apparel/shirt-front-grey-v5.jpg",
        "/products/apparel/shirt-back-grey-voronyz.jpg",
      ],
    },
    skuPrefix: "APP-TEE",
    comingSoon: false,
  },
  // ── Sweaters (multi-product) ────────────────────────────────────────────
  {
    slug: "voronyz-core-hoodie",
    subcategory: "sweaters",
    name: "The Atelier Hoodie",
    description: "Heavyweight fleece hoodie with a clean, modern cut.",
    priceCents: HOODIE_PRICE_CENTS,
    colors: ["black", "grey", "white"],
    sizes: [...APPAREL_SIZES],
    image: "/products/apparel/hoodie-atelier-black-front-logo.jpg",
    images: [
      "/products/apparel/hoodie-atelier-black-front-logo.jpg",
      "/products/apparel/hoodie-atelier-black-back-voronyz.jpg",
    ],
    colorImages: {
      black: [
        "/products/apparel/hoodie-atelier-black-front-logo.jpg",
        "/products/apparel/hoodie-atelier-black-back-voronyz.jpg",
      ],
      grey: [
        "/products/apparel/hoodie-atelier-grey-front-logo.jpg",
        "/products/apparel/hoodie-atelier-grey-back-voronyz-v731.jpg",
      ],
      white: [
        // v5 front = same silhouette as black (retinted), edge-decontaminated.
        "/products/apparel/hoodie-atelier-white-front-logo-v5.jpg",
        "/products/apparel/hoodie-atelier-white-back-voronyz.jpg",
      ],
    },
    skuPrefix: "APP-HOOD",
    comingSoon: false,
  },
];

export const APPAREL_SLUGS = APPAREL_CATALOG.map((item) => item.slug);

export const APPAREL_CATEGORY = "apparel" as const;

export function isObsoleteApparelSlug(slug: string | null | undefined): boolean {
  const key = (slug || "").trim().toLowerCase();
  return (OBSOLETE_APPAREL_SLUGS as readonly string[]).includes(key);
}

export function isApparelSlug(slug: string | null | undefined): boolean {
  const key = (slug || "").trim().toLowerCase();
  return APPAREL_SLUGS.includes(key);
}

export function getApparelItem(slug: string | null | undefined) {
  const key = (slug || "").trim().toLowerCase();
  return APPAREL_CATALOG.find((item) => item.slug === key) ?? null;
}

/** In-memory product shape used when the catalog listing is known but the DB is unreachable. */
export function apparelCatalogProduct(item: ApparelCatalogItem) {
  const now = new Date(0);
  return {
    id: item.slug,
    slug: item.slug,
    name: item.name,
    description: item.description,
    priceCents: item.priceCents,
    currency: "usd",
    images: getApparelImages(item),
    primaryColors: [...item.colors],
    secondaryColors: [] as string[],
    sizes: [...item.sizes],
    variants: item.colors.map((color) => ({
      id: `${item.skuPrefix}-${color}`,
      color,
      sku: apparelSku(item.skuPrefix, color),
      stock: apparelVariantStock(item, color),
      priceCents: apparelPriceCentsForSelection(item, { color }),
    })),
    createdAt: now,
    updatedAt: now,
  };
}

type CatalogPricedProduct<T extends { priceCents: number; variants: Array<{ color: string; priceCents: number | null }> }> = T;

/**
 * Prefer catalog list prices over a stale DB row.
 * DB still wins for variant ids / stock (cart + checkout need live keys).
 * Without this, PDP / JSON-LD keep serving old `product.priceCents` until
 * `ensureApparelProducts` happens to run after a catalog price change.
 */
export function withCatalogListPrices<
  T extends {
    priceCents: number;
    variants: Array<{ color: string; priceCents: number | null }>;
  },
>(dbProduct: T, catalogProduct: CatalogPricedProduct<T> | null | undefined): T {
  if (!catalogProduct) return dbProduct;
  const catalogByColor = new Map(
    catalogProduct.variants.map((variant) => [
      (variant.color || "").trim().toLowerCase(),
      variant.priceCents,
    ]),
  );
  return {
    ...dbProduct,
    priceCents: catalogProduct.priceCents,
    variants: dbProduct.variants.map((variant) => {
      const key = (variant.color || "").trim().toLowerCase();
      const catalogCents = catalogByColor.get(key);
      return {
        ...variant,
        priceCents:
          typeof catalogCents === "number" && catalogCents > 0
            ? catalogCents
            : catalogProduct.priceCents,
      };
    }),
  };
}

export function getApparelSubcategory(id: string | null | undefined) {
  return APPAREL_SUBCATEGORIES.find((item) => item.id === id) ?? null;
}

export function isApparelSubcategoryId(
  id: string | null | undefined,
): id is ApparelSubcategoryId {
  return Boolean(getApparelSubcategory(id));
}

export function isLegacyApparelAccessorySubcategory(
  id: string | null | undefined,
): boolean {
  const key = (id || "").trim().toLowerCase();
  return (LEGACY_APPAREL_ACCESSORY_SUBCATEGORIES as readonly string[]).includes(key);
}

export function isLegacyRemovedApparelSubcategory(
  id: string | null | undefined,
): boolean {
  const key = (id || "").trim().toLowerCase();
  return (LEGACY_REMOVED_APPAREL_SUBCATEGORIES as readonly string[]).includes(key);
}

export function isCollectionSubcategory(id: string | null | undefined): boolean {
  return getApparelSubcategory(id)?.listing === "collection";
}

export function isStandaloneSubcategory(id: string | null | undefined): boolean {
  return getApparelSubcategory(id)?.listing === "standalone";
}

/** All catalog items in a subcategory (ordered as in APPAREL_CATALOG). */
export function getApparelBySubcategory(id: ApparelSubcategoryId): ApparelCatalogItem[] {
  return APPAREL_CATALOG.filter((item) => item.subcategory === id);
}

export function getStandaloneApparelItems(): ApparelCatalogItem[] {
  return APPAREL_CATALOG.filter(
    (item) => getApparelSubcategory(item.subcategory)?.listing === "standalone",
  );
}

/** Cover image for a subcategory hub card (first product image). */
export function getSubcategoryCover(id: ApparelSubcategoryId): string | null {
  return getApparelBySubcategory(id)[0]?.image ?? null;
}

/** Listing URL for a subcategory (`/apparel/shirts`, `/apparel/sweaters`, …). */
export function apparelSubcategoryHref(id: ApparelSubcategoryId): string {
  return `/apparel/${id}`;
}

/**
 * Back-link target for a product detail page.
 * Live apparel listings return to the Apparel hub.
 */
export function apparelProductShopHref(slug: string | null | undefined): string {
  const item = getApparelItem(slug);
  if (!item) return "/apparel";
  if (getApparelSubcategory(item.subcategory)?.listing === "standalone") {
    return apparelSubcategoryHref(item.subcategory);
  }
  return "/apparel";
}

export function apparelProductShopLabel(slug: string | null | undefined): string {
  const item = getApparelItem(slug);
  if (!item) return "Back to Apparel";
  const sub = getApparelSubcategory(item.subcategory);
  if (sub?.listing === "standalone") return `Back to ${sub.label}`;
  return "Back to Apparel";
}

export function apparelSku(prefix: string, color: string) {
  const code = color.replace(/[^a-z0-9]/gi, "").slice(0, 3).toUpperCase() || "CLR";
  return `${prefix}-${code}`;
}

function normalizeApparelColor(color: string) {
  return color.trim().toLowerCase();
}

/** True when a catalog color is explicitly marked out of stock. */
export function isApparelColorOutOfStock(
  item: ApparelCatalogItem,
  color: string,
): boolean {
  const key = normalizeApparelColor(color);
  return (item.outOfStockColors ?? []).some(
    (entry) => normalizeApparelColor(entry) === key,
  );
}

/**
 * Variant stock written to the DB. Coming-soon pieces stay at 0 (pre-order
 * path) unless a color is also listed as out of stock — same 0, but the
 * product page treats those colors as unbuyable.
 */
export function apparelVariantStock(
  item: ApparelCatalogItem,
  color: string,
): number {
  if (isApparelColorOutOfStock(item, color)) return 0;
  return item.comingSoon ? 0 : 999;
}

export function isApparelSizeAvailable(
  item: ApparelCatalogItem,
  size: string,
): boolean {
  if (!item.sizes.includes(size)) return false;
  if (!item.availableSizes || item.availableSizes.length === 0) return true;
  return item.availableSizes.includes(size);
}

/** Sizes that stay listed but cannot be purchased. */
export function apparelUnavailableSizes(item: ApparelCatalogItem): string[] {
  if (!item.availableSizes || item.availableSizes.length === 0) return [];
  return item.sizes.filter((size) => !item.availableSizes!.includes(size));
}

function normalizeApparelSizeKey(size: string | null | undefined): string {
  return (size || "").trim().toUpperCase();
}

/** Unit price for a catalog size. Medium / omitted sizes use `priceCents`. */
export function apparelPriceCentsForSize(
  item: ApparelCatalogItem,
  size?: string | null,
): number {
  return apparelPriceCentsForSelection(item, { size });
}

/**
 * Unit price for a color + size. Color upcharges stack on the size ladder
 * (the size map is the base/black color, relative to Medium).
 */
export function apparelPriceCentsForSelection(
  item: ApparelCatalogItem,
  args?: { size?: string | null; color?: string | null },
): number {
  const colorKey = args?.color ? normalizeApparelColor(args.color) : "";
  const colorBase =
    colorKey && typeof item.colorPriceCents?.[colorKey] === "number"
      ? item.colorPriceCents[colorKey]!
      : item.priceCents;
  const sizeKey = normalizeApparelSizeKey(args?.size);
  if (!sizeKey) return colorBase;
  const sizePrice = item.sizePriceCents?.[sizeKey];
  if (typeof sizePrice !== "number" || sizePrice <= 0) return colorBase;
  if (item.colorPriceCents && Object.keys(item.colorPriceCents).length > 0) {
    const medium = item.sizePriceCents?.M ?? item.priceCents;
    return colorBase + (sizePrice - medium);
  }
  return sizePrice;
}

/** Floor kept for sale helpers; brand-value apparel has no compare-at sale. */
export const HOODIE_MIN_SALE_CENTS = HOODIE_PRICE_CENTS;

export type ApparelPriceOffer = {
  priceCents: number;
  compareAtCents: number;
  percentOff: number;
};

function percentOffFrom(compareAtCents: number, priceCents: number): number {
  if (compareAtCents <= 0 || priceCents >= compareAtCents) return 0;
  return Math.round((1 - priceCents / compareAtCents) * 100);
}

/** Advertised sale (struck-through compare-at + paid price). Tees without compare-at return null. */
export function getApparelSizeOffer(
  slug: string | null | undefined,
  size: string | null | undefined,
  color?: string | null,
): ApparelPriceOffer | null {
  const item = getApparelItem(slug);
  if (!item?.sizeCompareAtCents) return null;
  const key = normalizeApparelSizeKey(size) || "M";
  const priceCents = Math.max(
    HOODIE_MIN_SALE_CENTS,
    apparelPriceCentsForSelection(item, { size: key, color }),
  );
  const sizeCompare = item.sizeCompareAtCents[key] ?? item.sizeCompareAtCents.M;
  if (typeof sizeCompare !== "number" || sizeCompare <= priceCents) return null;
  const colorKey = color ? normalizeApparelColor(color) : "";
  const hasColorUpcharge =
    Boolean(colorKey) &&
    typeof item.colorPriceCents?.[colorKey] === "number" &&
    item.colorPriceCents[colorKey] !== item.priceCents;
  // Base color uses the size “was” map; upcharged colors keep the same ~60% off.
  const compareAtCents = hasColorUpcharge ? Math.round(priceCents / 0.4) : sizeCompare;
  if (compareAtCents <= priceCents) return null;
  return {
    priceCents,
    compareAtCents,
    percentOff: percentOffFrom(compareAtCents, priceCents),
  };
}

export function getApparelListingOffer(slug: string | null | undefined): ApparelPriceOffer | null {
  return getApparelSizeOffer(slug, "M");
}

/**
 * Checkout/cart unit price: apparel size map when present, filament bulk tiers
 * when the slug is filament, Celtic Mist size prices when applicable,
 * Blueprints catalog list price when the slug is STL/Blueprints,
 * otherwise the database (or cart) fallback.
 */
export function catalogUnitPriceCents(args: {
  productSlug?: string | null;
  size?: string | null;
  color?: string | null;
  quantity?: number | null;
  fallbackCents: number;
}): number {
  if (isDigitalProductSlug(args.productSlug)) {
    return STL_FILES_PRICE_CENTS;
  }
  if (isFilamentProductSlug(args.productSlug)) {
    return filamentUnitPriceCents(args.quantity ?? 1);
  }
  if (isCelticMistSlug(args.productSlug)) {
    return celticMistUnitPriceCents(args.size, args.fallbackCents);
  }
  const item = getApparelItem(args.productSlug);
  if (!item) return args.fallbackCents;
  return apparelPriceCentsForSelection(item, { size: args.size, color: args.color });
}
