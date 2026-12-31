import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureCatalogProducts } from "@/lib/ensureCatalogProducts";
import {
  alienRunnersCatalogProduct,
  apocalypseBootsCatalogProduct,
  dragonflyCatalogProduct,
  loafersCatalogProduct,
  slipOnsCatalogProduct,
  v3SlidesCatalogProduct,
} from "@/lib/footwear";
import { gatorsCatalogProduct } from "@/lib/gators";
import { getProductThumbnail } from "@/lib/productImages";
import { QUIZ_PROFILES, type QuizProfileId } from "@/lib/quiz";

export const dynamic = "force-dynamic";

function catalogFallbackForSlug(slug: string) {
  switch (slug) {
    case "v3-slides":
      return v3SlidesCatalogProduct();
    case "slip-ons":
      return slipOnsCatalogProduct();
    case "dragonfly":
      return dragonflyCatalogProduct();
    case "apocalypse-boots":
      return apocalypseBootsCatalogProduct();
    case "alien-runners":
      return alienRunnersCatalogProduct();
    case "loafers":
      return loafersCatalogProduct();
    case "gators":
      return gatorsCatalogProduct();
    default:
      return null;
  }
}

function serializeQuizProduct(product: {
  id: string;
  slug: string;
  name: string;
  description: string;
  priceCents: number;
  currency: string;
  images?: unknown;
  primaryColors?: string[] | readonly string[];
  sizes?: string[] | readonly string[];
  variants?: Array<{
    id: string;
    color: string;
    stock: number;
    sku: string;
    priceCents: number | null;
  }>;
}) {
  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    description: product.description,
    priceCents: product.priceCents,
    currency: product.currency,
    primaryColors: [...(product.primaryColors ?? [])],
    sizes: [...(product.sizes ?? [])],
    variants: product.variants ?? [],
    thumbnail: getProductThumbnail({ slug: product.slug, images: product.images }),
  };
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const slugsParam = searchParams.get("slugs") || "";
  const profileParam = (searchParams.get("profile") || "").trim() as QuizProfileId | "";

  let slugs = slugsParam
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

  if (slugs.length === 0 && profileParam && QUIZ_PROFILES[profileParam]) {
    slugs = [...QUIZ_PROFILES[profileParam].productSlugs];
  }

  if (slugs.length === 0) {
    return NextResponse.json({ products: [] });
  }

  // Cap to a small recommendation set (full flagship lineup is five models)
  slugs = [...new Set(slugs)].slice(0, 5);

  const order = new Map(slugs.map((slug, index) => [slug, index]));

  try {
    await ensureCatalogProducts();

    const products = await prisma.product.findMany({
      where: { slug: { in: slugs } },
      select: {
        id: true,
        slug: true,
        name: true,
        description: true,
        priceCents: true,
        currency: true,
        images: true,
        primaryColors: true,
        sizes: true,
        variants: {
          select: {
            id: true,
            color: true,
            stock: true,
            sku: true,
            priceCents: true,
          },
        },
      },
    });

    products.sort(
      (a, b) =>
        (order.get(a.slug) ?? Number.MAX_SAFE_INTEGER) -
        (order.get(b.slug) ?? Number.MAX_SAFE_INTEGER)
    );

    if (products.length > 0) {
      return NextResponse.json({
        products: products.map((p) => serializeQuizProduct(p)),
      });
    }
  } catch (err) {
    console.error("Failed to load quiz products from DB, using catalog fallback:", err);
  }

  const fallback = slugs
    .map((slug) => catalogFallbackForSlug(slug))
    .filter((p): p is NonNullable<typeof p> => Boolean(p))
    .map((p) => serializeQuizProduct(p));

  if (fallback.length === 0) {
    return NextResponse.json({ error: "Could not load products." }, { status: 500 });
  }

  return NextResponse.json({ products: fallback });
}
