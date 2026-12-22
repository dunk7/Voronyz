import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getProductThumbnail } from "@/lib/productImages";
import { ensureAccessoriesCatalog, ensureCatalogProducts, ensureFootwearCatalog, ensureHealthCatalog } from "@/lib/ensureCatalogProducts";
import { getFootwearCatalogSeed } from "@/lib/footwear";
import {
  filterAccessoryProducts,
  filterApparelProducts,
  filterFootwearProducts,
  filterHealthProducts,
} from "@/lib/productCategories";
import { getAccessoryCatalogSeed } from "@/lib/filament";
import {
  getHealthCatalogSeed,
} from "@/lib/trailMix";
import { APPAREL_CATALOG, getApparelImages, isObsoleteApparelSlug } from "@/lib/apparel";

// Normalize text for better matching (remove hyphens, spaces, convert to lowercase)
function normalizeText(text: string): string {
  return text.toLowerCase().replace(/[-\s]/g, "");
}

const PRODUCT_SELECT = {
  id: true,
  slug: true,
  name: true,
  description: true,
  priceCents: true,
  currency: true,
  category: true,
  subcategory: true,
  images: true,
  primaryColors: true,
  sizes: true,
  createdAt: true,
  updatedAt: true,
} as const;

type CategoryParam = "footwear" | "accessories" | "health" | "apparel" | "all";

function parseCategory(raw: string | null): CategoryParam {
  const key = (raw || "").trim().toLowerCase();
  if (key === "footwear" || key === "accessories" || key === "health" || key === "apparel") {
    return key;
  }
  return "all";
}

function applyCategoryFilter<T extends { slug: string }>(
  products: T[],
  category: CategoryParam,
): T[] {
  if (category === "footwear") return filterFootwearProducts(products);
  if (category === "accessories") return filterAccessoryProducts(products);
  if (category === "health") return filterHealthProducts(products);
  if (category === "apparel") return filterApparelProducts(products);
  return products;
}

type SearchableProduct = {
  id: string;
  slug: string;
  name: string;
  description: string;
  priceCents: number;
  currency: string;
  images?: unknown;
  thumbnail?: string;
  createdAt: string | Date;
  updatedAt: string | Date;
};

/** Last-resort catalog when the database is unreachable so the shop never goes blank. */
function getStaticCatalogFallback(): SearchableProduct[] {
  const now = new Date().toISOString();
  const footwear = getFootwearCatalogSeed();
  const accessories = getAccessoryCatalogSeed();
  const health = getHealthCatalogSeed();
  const apparel = APPAREL_CATALOG.map((item) => {
    const images = getApparelImages(item);
    return {
      id: `catalog-${item.slug}`,
      slug: item.slug,
      name: item.name,
      description: item.description,
      priceCents: item.priceCents,
      currency: "usd",
      images,
      thumbnail: item.image,
      createdAt: now,
      updatedAt: now,
    };
  });
  return [...footwear, ...accessories, ...health, ...apparel];
}

function productMatchesQuery(
  product: { name: string; slug: string; description?: string | null },
  query: string,
): boolean {
  const normalizedQuery = normalizeText(query);
  const normalizedName = normalizeText(product.name);
  const normalizedSlug = normalizeText(product.slug);
  const normalizedDescription = normalizeText(product.description || "");
  const q = query.toLowerCase();

  if (
    normalizedName.includes(normalizedQuery) ||
    normalizedSlug.includes(normalizedQuery) ||
    normalizedDescription.includes(normalizedQuery)
  ) {
    return true;
  }
  if (
    product.name.toLowerCase().includes(q) ||
    product.slug.toLowerCase().includes(q) ||
    (product.description || "").toLowerCase().includes(q)
  ) {
    return true;
  }
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .some((word) => {
      const normalizedWord = normalizeText(word);
      return (
        normalizedName.includes(normalizedWord) ||
        normalizedSlug.includes(normalizedWord) ||
        normalizedDescription.includes(normalizedWord) ||
        product.name.toLowerCase().includes(word) ||
        product.slug.toLowerCase().includes(word) ||
        (product.description || "").toLowerCase().includes(word)
      );
    });
}

function sortProductsByQueryRelevance<
  T extends { name: string; slug: string; createdAt: string | Date },
>(products: T[], query: string): T[] {
  const normalizedQuery = normalizeText(query);
  return [...products].sort((a, b) => {
    const aName = normalizeText(a.name);
    const aSlug = normalizeText(a.slug);
    const bName = normalizeText(b.name);
    const bSlug = normalizeText(b.slug);

    const aExact = aName === normalizedQuery || aSlug === normalizedQuery;
    const bExact = bName === normalizedQuery || bSlug === normalizedQuery;
    if (aExact && !bExact) return -1;
    if (!aExact && bExact) return 1;

    const aStarts = aName.startsWith(normalizedQuery) || aSlug.startsWith(normalizedQuery);
    const bStarts = bName.startsWith(normalizedQuery) || bSlug.startsWith(normalizedQuery);
    if (aStarts && !bStarts) return -1;
    if (!aStarts && bStarts) return 1;

    const aNameHit = aName.includes(normalizedQuery);
    const bNameHit = bName.includes(normalizedQuery);
    if (aNameHit && !bNameHit) return -1;
    if (!aNameHit && bNameHit) return 1;

    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q");
  const limit = searchParams.get("limit");
  const category = parseCategory(searchParams.get("category"));

  try {
    // Category listings skip heavy apparel upserts when possible.
    if (category === "footwear" && !(query && query.trim().length > 0)) {
      await ensureFootwearCatalog();
    } else if (category === "accessories" && !(query && query.trim().length > 0)) {
      await ensureAccessoriesCatalog();
    } else if (category === "health" && !(query && query.trim().length > 0)) {
      await ensureHealthCatalog();
    } else {
      await ensureCatalogProducts();
    }

    let products;

    if (query && query.trim().length > 0) {
      // Search mode — normalize name/slug/description for hyphen-tolerant matching.
      const allProducts = await prisma.product.findMany({
        select: PRODUCT_SELECT,
      });

      products = sortProductsByQueryRelevance(
        allProducts.filter((product) => productMatchesQuery(product, query)),
        query,
      );

      if (limit) {
        products = products.slice(0, parseInt(limit));
      }
    } else {
      // All products mode
      products = await prisma.product.findMany({
        select: PRODUCT_SELECT,
        orderBy: { createdAt: "desc" },
      });
    }

    const filtered = applyCategoryFilter(products, category).filter(
      (product) => !isObsoleteApparelSlug(product.slug),
    );

    // Collaborative grid is seed-first. If the DB row is not written yet, still
    // return the static listing so a new product is visible on the live site.
    let listed: Array<{ slug: string; images?: unknown }> = filtered;
    if (category === "health" && !(query && query.trim().length > 0)) {
      const present = new Set(filtered.map((product) => product.slug));
      const missing = getHealthCatalogSeed().filter((product) => !present.has(product.slug));
      if (missing.length > 0) {
        listed = [...missing, ...filtered];
      }
    }

    // Single-product categories — never return/cache an empty listing.
    if (
      (category === "health" || category === "accessories") &&
      listed.length === 0 &&
      !(query && query.trim().length > 0)
    ) {
      const fallback = applyCategoryFilter(getStaticCatalogFallback(), category);
      return NextResponse.json(
        { products: fallback },
        {
          headers: {
            "Cache-Control": "public, s-maxage=10, stale-while-revalidate=30",
          },
        },
      );
    }

    const productsWithThumbnail = listed.map((p) => ({
      ...p,
      thumbnail: getProductThumbnail({ slug: p.slug, images: p.images }),
    }));

    return NextResponse.json(
      { products: productsWithThumbnail },
      {
        headers: {
          // Short browser/CDN cache — footwear grid feels instant on revisit.
          "Cache-Control": "public, s-maxage=30, stale-while-revalidate=120",
        },
      },
    );
  } catch (error) {
    console.error("Search API error:", error);
    // Prefer a static catalog over an empty shop while DB/schema recovers.
    // When the shopper typed a query, still filter + rank — never dump the
    // whole catalog into the typeahead.
    let fallback = applyCategoryFilter(getStaticCatalogFallback(), category);
    if (query && query.trim().length > 0) {
      fallback = sortProductsByQueryRelevance(
        fallback.filter((product) => productMatchesQuery(product, query)),
        query,
      );
      if (limit) {
        fallback = fallback.slice(0, parseInt(limit));
      }
    }
    const productsWithThumbnail = fallback.map((p) => ({
      ...p,
      thumbnail: getProductThumbnail({ slug: p.slug, images: p.images }),
    }));
    return NextResponse.json(
      { error: "Failed to fetch products", products: productsWithThumbnail },
      { status: 200 },
    );
  }
}
