import {
  FOOTWEAR_PRIMARY_COLORS,
  footwearCatalogStock,
} from "@/lib/footwearColors";

export const GATORS_SLUG = "gators";
export const GATORS_NAME = "The Gators";
export const GATORS_PRICE_CENTS = 10000; // $100
export const GATORS_THUMBNAIL_URL = "/products/gators/gators-studio.jpg";
/** Landscape All Footwear card — full clog stays in the 16:9 crop. */
export const GATORS_LISTING_COVER_URL = "/products/gators/gators-listing-cover.jpg";

export const GATORS_DESCRIPTION_SHORT =
  "Engineered for all-day clog comfort, built to last. Inspired by the alligator — chunky cushion, easy slip-on.";

export const GATORS_DESCRIPTION =
  "Engineered for all-day clog comfort, built to last. Meet The Gators 🐊 — a comfort-first clog with serious bite. Named for the alligator, these easy slip-ons blend a rounded closed toe, open back, and a thick cushioned platform so every step feels soft and supported. Clogs are built for all-day wear: slide them on, stay comfortable, and go. The Gators take that classic clog comfort and give it a gator attitude — grippy sole energy, a breathable mesh upper, and a silhouette that looks as bold as it feels. Limited run — low stock.";

export const GATORS_HOW_ITS_MADE =
  "3D-printed as a clog with a breathable mesh upper and a thick, ribbed midsole. Printed to order in your color for comfort and durability.";

export const GATORS_IMAGES = [GATORS_THUMBNAIL_URL] as const;

/** Colors shoppers can pick — Black, White, Alien Neon Green active; Pink + Bisque sold out. */
export const GATORS_PRIMARY_COLORS = FOOTWEAR_PRIMARY_COLORS;

export const GATORS_SIZES = ["5", "6", "7", "8", "9", "10", "11", "12"] as const;

/** Black / White / Alien Neon Green active; Pink + Bisque sold out. */
export const GATORS_VARIANTS = [
  { color: "black", sku: "GT-BLK", stock: footwearCatalogStock("black") },
  { color: "white", sku: "GT-WHT", stock: footwearCatalogStock("white") },
  { color: "green", sku: "GT-GRN", stock: footwearCatalogStock("green") },
  { color: "pink", sku: "GT-PNK", stock: footwearCatalogStock("pink") },
  { color: "grey", sku: "GT-GRY", stock: 0 },
  { color: "bisque", sku: "GT-TAN", stock: footwearCatalogStock("bisque") },
] as const;

/** In-memory listing when the catalog DB is unreachable. */
export function gatorsCatalogProduct() {
  const now = new Date(0);
  return {
    id: GATORS_SLUG,
    slug: GATORS_SLUG,
    name: GATORS_NAME,
    description: GATORS_DESCRIPTION_SHORT,
    priceCents: GATORS_PRICE_CENTS,
    currency: "usd",
    images: [...GATORS_IMAGES],
    primaryColors: [...GATORS_PRIMARY_COLORS],
    secondaryColors: [] as string[],
    sizes: [...GATORS_SIZES],
    variants: GATORS_VARIANTS.map((v) => ({
      id: v.sku,
      color: v.color,
      sku: v.sku,
      stock: v.stock,
      priceCents: null as number | null,
    })),
    createdAt: now,
    updatedAt: now,
  };
}
