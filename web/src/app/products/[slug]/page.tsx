import { prisma } from "@/lib/prisma";
import PdpGalleryBuyBox from "@/components/products/PdpGalleryBuyBox";
import {
  FilamentMaterialDescription,
  FilamentMaterialFilters,
  FilamentPageFrame,
  FilamentPrintSettings,
} from "@/components/products/FilamentSelection";
import FAQ from "@/components/FAQ";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Metadata } from "next";
import { ensureCatalogProducts } from "@/lib/ensureCatalogProducts";
import {
  TRAIL_MIX_DESCRIPTION,
  TRAIL_MIX_FLAVORS,
  TRAIL_MIX_HOW_ITS_MADE,
  TRAIL_MIX_IMAGES,
  TRAIL_MIX_NAME,
  TRAIL_MIX_SLUG,
  TRAIL_MIX_THUMBNAIL_URL,
} from "@/lib/trailMix";
import {
  CELTIC_MIST_BRAND,
  CELTIC_MIST_SIZE_PRICE_CENTS,
  celticMistCatalogProduct,
  getCelticMistProduct,
  isCelticMistSlug,
  type CelticMistSlug,
} from "@/lib/celticMist";
import {
  GATORS_DESCRIPTION,
  GATORS_HOW_ITS_MADE,
  GATORS_IMAGES,
  GATORS_NAME,
  GATORS_SLUG,
  GATORS_THUMBNAIL_URL,
  gatorsCatalogProduct,
} from "@/lib/gators";
import {
  FILAMENT_COMPARE_AT_CENTS,
  FILAMENT_DEFAULT_COLOR,
  FILAMENT_DESCRIPTION,
  FILAMENT_IMAGES,
  FILAMENT_MATERIALS,
  FILAMENT_NAME,
  filamentImagesByVariant,
  FILAMENT_PRIMARY_COLORS,
  FILAMENT_SLUG,
  FILAMENT_THUMBNAIL_URL,
  filamentCatalogProduct,
  filamentSoldOut,
} from "@/lib/filament";
import {
  STL_FILES_ALT_IMAGE_URL,
  STL_FILES_DESCRIPTION,
  STL_FILES_HOW_ITS_MADE,
  STL_FILES_IMAGES,
  STL_FILES_NAME,
  STL_FILES_SLUG,
  STL_FILES_THUMBNAIL_URL,
  STL_SHOE_FILES,
  STL_SHOE_MEDIA,
  stlFilesCatalogProduct,
  stlFilesColorImages,
} from "@/lib/stlFiles";
import { isAccessorySlug, isApparelSlug, isFootwearSlug, isHealthSlug } from "@/lib/productCategories";
import { FOOTWEAR_PRIMARY_COLORS } from "@/lib/footwearColors";
import { showroomColorImagesForProduct } from "@/lib/showroom";
import {
  DRAGONFLY_DESCRIPTION,
  SLIP_ONS_DESCRIPTION,
  SLIP_ONS_PRICE_CENTS,
  V3_SLIDES_DESCRIPTION,
  V3_SLIDES_HERO_IMAGE,
  V3_SLIDES_HOW_ITS_MADE,
  V3_SLIDES_IMAGE_ALTS,
  V3_SLIDES_IMAGES,
  V3_SLIDES_META_DESCRIPTION,
  dragonflyCatalogProduct,
  slipOnsCatalogProduct,
  slipOnsColorImages,
  v3SlidesCatalogProduct,
} from "@/lib/footwear";
import {
  applyTanFootwearRemainingToVariants,
  getTanFootwearRemaining,
  isTanFootwearSlug,
} from "@/lib/tanFootwearStock";
import {
  apparelCatalogProduct,
  apparelProductShopHref,
  apparelProductShopLabel,
  apparelUnavailableSizes,
  getApparelItem,
  getApparelImages,
  getApparelImagesForColor,
  isObsoleteApparelSlug,
} from "@/lib/apparel";
import { redirect } from "next/navigation";
import JsonLd from "@/components/seo/JsonLd";
import { brandDescription, brandTitle, faqPageJsonLd, productJsonLd } from "@/lib/seo";
import type { FAQItem } from "@/components/FAQ";
import { V3_SLIDES_360, spin360FrameSrc, type Spin360Config } from "@/lib/spin360";

// Avoid build-time database access (SSG) in environments where the DB may not be reachable.
// This page is rendered on-demand.
export const dynamic = "force-dynamic";

function pdpMetadata(args: {
  titleName: string;
  description: string;
  images: string[];
  slug: string;
}): Metadata {
  const title = brandTitle(args.titleName);
  const description = brandDescription(args.description);
  const images = args.images.length > 0 ? args.images : [V3_SLIDES_HERO_IMAGE];
  const ogImages = images.map((src) => ({
    url: src,
    alt:
      (args.slug === "v3-slides" && V3_SLIDES_IMAGE_ALTS[src]) ||
      `${args.titleName} from Voronyz`,
  }));
  return {
    title,
    description,
    alternates: { canonical: `/products/${args.slug}` },
    openGraph: {
      title,
      description,
      url: `/products/${args.slug}`,
      images: ogImages,
      type: "website",
      siteName: "Voronyz",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: images,
    },
  };
}

/** Retired apparel product pages → remaining listing or Apparel hub. */
const OBSOLETE_APPAREL_PRODUCT_REDIRECTS: Record<string, string> = {
  "voronyz-technical-pants": "/apparel",
  "voronyz-lounge-sweats": "/apparel",
  "voronyz-lattice-shoe-trees": "/apparel",
  "voronyz-charm-bracelet": "/apparel",
  "voronyz-keychain": "/apparel",
  "voronyz-necklace": "/apparel",
  "voronyz-rc-car-stickers": "/apparel",
  "voronyz-nice-shirt": "/products/voronyz-oversized-tee",
  "voronyz-shorts": "/apparel",
  "voronyz-joggers": "/apparel",
  "voronyz-shell-jacket": "/apparel",
  "voronyz-scarf": "/apparel",
  "voronyz-uv-hat": "/apparel",
  "voronyz-water-bottle": "/apparel",
  "voronyz-lock-squirt-bottle": "/apparel",
  "voronyz-performance-socks": "/apparel",
  "voronyz-jewelry-collab": "/apparel",
  "voronyz-drone-parts": "/apparel",
  "voronyz-lace-locks": "/apparel",
  "voronyz-stickers": "/apparel",
  "voronyz-cool-shades": "/apparel",
};

type Media = {
  type: "image" | "video" | "spin360";
  src: string;
  alt?: string;
  poster?: string;
  spin360?: Spin360Config;
};

type ProductWithVariants = {
  id: string;
  slug: string;
  name: string;
  description: string;
  priceCents: number;
  currency: string;
  images: string[];
  primaryColors: string[];
  secondaryColors?: string[];
  sizes: string[];
  variants: {
    id: string;
    color: string;
    sku: string;
    stock: number;
    priceCents: number | null;
  }[];
  createdAt: Date;
  updatedAt: Date;
};

export default async function ProductDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const key = slug.trim().toLowerCase();
  if (key === "voronyz-lattice-insoles") {
    notFound();
  }
  if (key === "keychain" || key === "violette-ponybead-animals") {
    redirect("/health");
  }
  const obsoleteRedirect = OBSOLETE_APPAREL_PRODUCT_REDIRECTS[key];
  if (obsoleteRedirect || isObsoleteApparelSlug(slug)) {
    redirect(obsoleteRedirect ?? "/apparel");
  }
  let product: ProductWithVariants | null = null;
  try {
    await ensureCatalogProducts();
    product = await prisma.product.findUnique({ 
      where: { slug }, 
      include: { 
        variants: {
          select: {
            id: true,
            color: true,
            stock: true,
            sku: true,
            priceCents: true,
          }
        }
      } 
    }) as ProductWithVariants;
  } catch (error) {
    console.error(`Failed to load product "${slug}":`, error);
    const catalogFallback = getApparelItem(slug);
    if (catalogFallback) {
      product = apparelCatalogProduct(catalogFallback);
    } else if (slug === "v3-slides") {
      product = v3SlidesCatalogProduct();
    } else if (slug === "slip-ons") {
      product = slipOnsCatalogProduct();
    } else if (slug === "dragonfly") {
      product = dragonflyCatalogProduct();
    } else if (slug === STL_FILES_SLUG) {
      product = stlFilesCatalogProduct();
    } else if (slug === GATORS_SLUG) {
      product = gatorsCatalogProduct();
    } else if (isCelticMistSlug(slug)) {
      product = celticMistCatalogProduct(slug as CelticMistSlug);
    } else if (slug === FILAMENT_SLUG) {
      product = filamentCatalogProduct();
    } else {
      return (
        <div className="bg-texture-white">
          <div className="container py-12 text-center">
            <h1 className="text-2xl font-semibold text-neutral-900 mb-4">Something went wrong</h1>
            <p className="text-neutral-600 mb-6">We couldn&apos;t load this product right now. Please try again later.</p>
            <Link href="/products" className="inline-flex items-center justify-center rounded-full bg-black text-white px-6 py-3 text-sm font-medium hover:bg-neutral-800">
              Back to Shop
            </Link>
          </div>
        </div>
      );
    }
  }
  if (!product) {
    const catalogFallback = getApparelItem(slug);
    if (catalogFallback) product = apparelCatalogProduct(catalogFallback);
    else if (slug === "v3-slides") product = v3SlidesCatalogProduct();
    else if (slug === "slip-ons") product = slipOnsCatalogProduct();
    else if (slug === "dragonfly") product = dragonflyCatalogProduct();
    else if (slug === STL_FILES_SLUG) product = stlFilesCatalogProduct();
    else if (slug === GATORS_SLUG) product = gatorsCatalogProduct();
    else if (slug === FILAMENT_SLUG) product = filamentCatalogProduct();
    else if (isCelticMistSlug(slug)) product = celticMistCatalogProduct(slug as CelticMistSlug);
  }
  if (!product) return <div className="container py-12 text-neutral-900">Not found.</div>;
  if (slug === STL_FILES_SLUG) product = stlFilesCatalogProduct();

  // Shared sitewide Bisque pool: show remaining across all footwear, not per-SKU stock.
  if (isTanFootwearSlug(slug)) {
    try {
      const bisqueRemaining = await getTanFootwearRemaining();
      product = {
        ...product,
        variants: applyTanFootwearRemainingToVariants(product.variants, bisqueRemaining),
      };
    } catch (error) {
      console.error("Failed to load shared Bisque footwear stock:", error);
    }
  }

  // V3 studio set: hero first; 360 viewer is appended at the end of the gallery.
  const defaultImages = [...V3_SLIDES_IMAGES];
  const dragonflyImages = [
    "/products/dragonfly/InShot_20260212_153903491.jpg",
    "/products/dragonfly/InShot_20260212_153516456.jpg",
    "/products/dragonfly/InShot_20260212_154319265.jpg",
    "/products/dragonfly/InShot_20260212_154545771.jpg",
    "/products/dragonfly/InShot_20260212_154719489.jpg",
    "/products/dragonfly/InShot_20260212_154956597.jpg",
    "/products/dragonfly/InShot_20260212_155434004.jpg",
    "/products/dragonfly/InShot_20260212_155809942.jpg",
    "/products/dragonfly/InShot_20260212_160512335.jpg",
  ];
  const slipOnsImages = [
    "/products/slip-ons/InShot_20260405_202911983.jpg",
    "/products/slip-ons/InShot_20260405_203151152.jpg",
    "/products/slip-ons/InShot_20260405_203425292.jpg",
    "/products/slip-ons/InShot_20260405_203601045.jpg",
    "/products/slip-ons/InShot_20260405_203736918.jpg",
    "/products/slip-ons/InShot_20260405_203930832.jpg",
    "/products/slip-ons/InShot_20260405_204113872.jpg",
    "/products/slip-ons/InShot_20260405_204333303.jpg",
  ];
  const images = slug === "v3-slides"
    ? defaultImages
    : slug === "dragonfly"
    ? dragonflyImages
    : slug === "slip-ons"
    ? slipOnsImages
    : slug === TRAIL_MIX_SLUG
    ? [...TRAIL_MIX_IMAGES]
    : isCelticMistSlug(slug)
    ? [...(getCelticMistProduct(slug)?.images ?? [])]
    : slug === GATORS_SLUG
    ? [...GATORS_IMAGES]
    : slug === FILAMENT_SLUG
    ? [...FILAMENT_IMAGES]
    : slug === STL_FILES_SLUG
    ? [...STL_FILES_IMAGES]
    : getApparelItem(slug)
    ? getApparelImages(getApparelItem(slug)!)
    : ((product.images as string[] | null) ?? defaultImages);
  const galleryMedia: Media[] = images.map((src) => ({
    type: "image" as const,
    src,
    alt:
      (slug === "v3-slides" && V3_SLIDES_IMAGE_ALTS[src]) ||
      `${product.name} — Voronyz 3D-printed footwear`,
  }));
  if (slug === "slip-ons") {
    galleryMedia.push({
      type: "video",
      src: "/products/slip-ons/C1150.mp4",
      poster: "/products/slip-ons/InShot_20260405_203151152.jpg",
    });
  }
  if (slug === "v3-slides") {
    // Last gallery slot — hero studio photo leads; full-color 360 spin closes the set.
    galleryMedia.push({
      type: "spin360",
      src: spin360FrameSrc(V3_SLIDES_360, 0),
      alt: "Voronyz Recovery Air Slides 360° view — drag to spin 3D-printed one-piece lattice slides",
      spin360: V3_SLIDES_360,
    });
  }

  const isDragonfly = slug === "dragonfly";
  const isSlipOns = slug === "slip-ons";
  const isTrailMix = slug === TRAIL_MIX_SLUG;
  const celticMist = getCelticMistProduct(slug);
  const isCelticMist = Boolean(celticMist);
  const isGators = slug === GATORS_SLUG;
  const isFilament = slug === FILAMENT_SLUG;
  const isStlFiles = slug === STL_FILES_SLUG;
  const apparelItem = getApparelItem(slug);
  const isApparel = Boolean(apparelItem);
  const apparelColorImages = apparelItem
    ? Object.fromEntries(
        apparelItem.colors.map((color) => [color, getApparelImagesForColor(apparelItem, color)]),
      )
    : undefined;
  const shopHref = isAccessorySlug(slug)
    ? "/accessories"
    : isHealthSlug(slug)
      ? "/health"
      : isApparelSlug(slug)
        ? apparelProductShopHref(slug)
        : "/products";
  const shopLabel = isAccessorySlug(slug)
    ? "Back to Engineering"
    : isHealthSlug(slug)
      ? "Back to Collaborative"
      : isApparelSlug(slug)
        ? apparelProductShopLabel(slug)
        : "Back to Shop";
  const displayName = isTrailMix
      ? TRAIL_MIX_NAME
      : isCelticMist
        ? celticMist!.name
      : isGators
        ? GATORS_NAME
        : isFilament
          ? FILAMENT_NAME
          : isStlFiles
            ? STL_FILES_NAME
          : apparelItem
            ? apparelItem.name
          : product.name;

  // Product-specific descriptions (oversized tee skips the top blurb — size picker covers fit)
  const displayDescription = slug === "v3-slides"
    ? V3_SLIDES_DESCRIPTION
    : slug === "dragonfly"
    ? DRAGONFLY_DESCRIPTION
    : isSlipOns
    ? SLIP_ONS_DESCRIPTION
    : isTrailMix
    ? TRAIL_MIX_DESCRIPTION
    : isCelticMist
    ? celticMist!.description
    : isGators
    ? GATORS_DESCRIPTION
    : isFilament
    ? FILAMENT_DESCRIPTION
    : isStlFiles
    ? STL_FILES_DESCRIPTION
    : apparelItem?.slug === "voronyz-oversized-tee"
    ? ""
    : product.description;

  const trailMixColors = isTrailMix
    ? TRAIL_MIX_FLAVORS.map((flavor) => flavor.id)
    : (product.primaryColors as string[]);

  const anyInStock =
    !isTrailMix &&
    !(isApparel && apparelItem?.comingSoon) &&
    product.variants.some((v) => v.stock > 0);
  const primarySku =
    product.variants.find((v) => v.stock > 0)?.sku ||
    product.variants[0]?.sku ||
    slug;
  const productSchema = productJsonLd({
    name: displayName,
    description:
      displayDescription ||
      product.description ||
      `${displayName} from Voronyz.`,
    slug,
    images: images.filter((src) => !src.endsWith(".mp4") && !src.endsWith(".webm")),
    priceCents: product.priceCents,
    currency: product.currency || "usd",
    sku: primarySku,
    inStock: anyInStock,
  });

  const filamentIsSoldOut = isFilament && filamentSoldOut();
  const productBadges = (
    <div className="flex flex-wrap gap-2">
      {isTrailMix || filamentIsSoldOut ? (
        <span className="rounded-full bg-neutral-900 px-3 py-1 text-xs font-semibold text-white">
          Sold Out
        </span>
      ) : isApparel && apparelItem?.comingSoon ? (
        <span className="rounded-full bg-neutral-900 px-3 py-1 text-xs font-semibold text-white">
          Pre-order
        </span>
      ) : (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-medium text-emerald-700">
          <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0H21M3.375 14.25V3.375c0-.621.504-1.125 1.125-1.125h9.75c.621 0 1.125.504 1.125 1.125v3.026M14.25 6.375h3.223c.398 0 .78.158 1.061.44l2.777 2.778a1.5 1.5 0 01.44 1.06V14.25m-8.25 0h8.25" />
          </svg>
          {isStlFiles ? "Digital file" : "Free US shipping"}
        </span>
      )}

      {isFilament && (
        <>
          <span className="rounded-full bg-black/5 px-3 py-1 text-xs text-neutral-700">1kg · 1.75mm</span>
          <span className="rounded-full bg-black/5 px-3 py-1 text-xs text-neutral-700">TPU 90A, TPU Air, or PLA</span>
        </>
      )}
      {isStlFiles && (
        <>
          <span className="rounded-full bg-black/5 px-3 py-1 text-xs text-neutral-700">STL file</span>
          <span className="rounded-full bg-black/5 px-3 py-1 text-xs text-neutral-700">Print yourself</span>
        </>
      )}
      {isGators && (
        <span className="rounded-full bg-amber-600 px-3 py-1 text-xs font-semibold text-white">
          Low Stock
        </span>
      )}
      {isCelticMist && celticMist && (
        <>
          <span className="rounded-full bg-black/5 px-3 py-1 text-xs text-neutral-700">{CELTIC_MIST_BRAND}</span>
          <span className="rounded-full bg-black/5 px-3 py-1 text-xs text-neutral-700">{celticMist.noteLabel}</span>
          <span className="rounded-full bg-black/5 px-3 py-1 text-xs text-neutral-700">Buy 2, Get 1 Free</span>
        </>
      )}
      {!isTrailMix && !isApparel && !isFilament && !isStlFiles && !isCelticMist && (
        <span className="rounded-full bg-black/5 px-3 py-1 text-xs text-neutral-700">
          Made to order in &lt;2 days
        </span>
      )}
      {!isTrailMix && !isApparel && !isFilament && !isStlFiles && !isCelticMist && (
        <span className="rounded-full bg-black/5 px-3 py-1 text-xs text-neutral-700">500 miles or 2 years</span>
      )}
      {isTrailMix && (
        <span className="rounded-full bg-black/5 px-3 py-1 text-xs text-neutral-700">3 flavors</span>
      )}
      {isGators && (
        <span className="rounded-full bg-black/5 px-3 py-1 text-xs text-neutral-700">Comfort clog</span>
      )}
      {isDragonfly && (
        <span className="rounded-full bg-black/5 px-3 py-1 text-xs text-neutral-700">Custom lace colors</span>
      )}
      {isSlipOns && (
        <span className="rounded-full bg-black/5 px-3 py-1 text-xs text-neutral-700">Single-tone upper</span>
      )}
    </div>
  );

  const faqItems: FAQItem[] = isFilament
    ? []
    : isStlFiles
      ? [
          { q: "What do I get?", a: "The print file for the shoe you select — Recovery Air Slides, Slip-Ons, Dragonflies, Apocalypse Boots, or Alien Runners. Each 3D printed shoe STL includes the left, right, and two-piece files when available." },
          { q: "How do I download it?", a: "After checkout, the confirmation page has a download button for the shoe you bought." },
          { q: "What filament should I use?", a: "TPU-90A, the same material we print footwear with. We sell it on Engineering." },
          { q: "How much is it?", a: "$1 per printable footwear STL file. Another shoe is another dollar. No shipping — it's a digital download for 3D printed shoes." },
          { q: "Why $1?", a: "Most footwear brands lock their engineering away. We'd rather open the files and let anyone with a printer test real TPU lattice shoes — more builders printing means better 3D printed footwear for everyone." },
        ]
      : isDragonfly
        ? [
            { q: "What colors are available?", a: "Black, White, and Alien Green. Laces can be any color you want." },
            { q: "Are they true to size?", a: "Yes — we offer Men's, Women's, and Kids' sizing. They're designed for a comfortable, snug fit right out of the box." },
            { q: "How long does production take?", a: "Each pair is 3D-printed to order. Production takes about 1-2 days, then ships out next business day." },
            { q: "Is shipping really free?", a: "Yes! We offer free shipping on all domestic US orders. No minimum purchase required. We currently only ship within the US." },
            { q: "Can I wash them?", a: "Absolutely. The lattice sole and upper are fully washable — toss them in the washer on a gentle cycle." },
          ]
        : isSlipOns
          ? [
              { q: "What colors can I order?", a: "Black, White, and Alien Green. Each pair is one solid body color." },
              { q: "Are they true to size?", a: "Use the Men's / Women's / Kids' toggles on the product page to pick your usual US size." },
              { q: "How long does production take?", a: "About 1–2 days to print, then we ship the next business day." },
              { q: "What are they made of?", a: "Flexible multi-density TPU lattice — soft underfoot, never hard plastic. 3D printed shoes made to order in the US." },
            ]
          : isTrailMix
            ? [
                { q: "What flavors are available?", a: "Wild Berry, Super Protein, and Chocolate — all currently sold out." },
                { q: "Does it come in sizes?", a: "No sizes — choose a flavor instead." },
                { q: "How much does it cost?", a: "$60 per bag when back in stock." },
                { q: "When will it restock?", a: "We're restocking the next batch soon. Check back on Collaborative." },
              ]
            : isCelticMist && celticMist
              ? [
                  { q: "What is Celtic Mist?", a: `${celticMist.note} A botanical freshening spray from our partner brand Celtic Mist — for body, belongings, and everyday spaces, including shoes.` },
                  { q: "Does it work with shoes?", a: "Yes — spray lightly from 6–8 in. onto shoes, sneakers, slides, and gym shoes for a fresh scent. Not for leather, silk, or delicate finishes. Spot-test first." },
                  { q: "Is this a sanitizer?", a: "No. This is a freshening spray for scent and everyday freshness — not a sanitizer, disinfectant, or medicine, and not intended to diagnose, treat, cure, or prevent fungal infections or any disease." },
                  { q: "How do I use it?", a: "Shake well before each use. Spray lightly from 6–8 in. onto body, shoes, clothes, and belongings, then allow to dry. Spot-test skin and fabric first." },
                  { q: "What sizes and prices?", a: "2 fl oz for $9.50 and 4 fl oz for $14.50 — matching Celtic Mist’s shop. Buy 2, Get 1 Free on any 3 bottles of the same size (mix and match scents)." },
                  { q: "Is shipping free?", a: "Yes — free shipping on domestic US orders." },
                ]
              : isApparel && !apparelItem?.comingSoon
                ? [
                    { q: "What sizes are available?", a: apparelItem?.slug === "voronyz-oversized-tee"
                      ? "The Voronyz Tee ships in XS, S, M, L, XL, and XXL. Smaller sizes cost less than Medium; larger sizes cost more."
                      : apparelItem?.slug === "voronyz-core-hoodie"
                        ? "XS–XXL. Large is priced under Medium — the deal size on this hoodie."
                      : "This piece runs XS–XXL." },
                    { q: "What colors are available?", a: apparelItem?.slug === "voronyz-oversized-tee"
                      ? "Black, white, and grey are in stock. Pick a color to see the matching front and back shots."
                      : apparelItem?.slug === "voronyz-core-hoodie"
                        ? "Black, grey, and white. Black uses the original hoodie photo; grey costs a little more, and white is the most expensive. The gallery updates to the selected color, with the back of the same hoodie on the second photo."
                        : apparelItem?.outOfStockColors?.includes("grey")
                        ? "Grey is currently out of stock. Choose another listed color."
                        : "Pick any listed color that is in stock." },
                    ...(apparelItem?.slug === "voronyz-core-hoodie"
                      ? [{ q: "How much does it cost?", a: "Price depends on size. Each hoodie is marked down about 60% from the listed compare-at — sale prices run from $74 (XS) to $99 (XXL), never under $70." }]
                      : []),
                    { q: "When will my order ship?", a: "Orders typically ship within a few business days. You'll get updates by email." },
                    { q: "Where can I browse the lineup?", a: "Open Apparel to browse by type — Shirts, Sweaters, and more." },
                    { q: "Is shipping free?", a: "Yes — free shipping on domestic US orders." },
                  ]
                : isApparel
                  ? [
                      { q: "What sizes are available?", a: "Most pieces run XS–XXL." },
                      { q: "What colors are available?", a: "Grey is currently out of stock on apparel. Other listed colors can be pre-ordered." },
                      { q: "Can I pre-order coming soon pieces?", a: "Yes. Choose your color and size, then pay now to join the waitlist. We ship your order when that product arrives — timing can be a day or much longer depending on the drop." },
                      { q: "When will my pre-order ship?", a: "As soon as we receive the product. You'll get updates by email. Pre-orders are paid reservations, not instant ship." },
                      { q: "Where can I browse the lineup?", a: "Open Apparel to browse by type — Shirts, Sweaters, and more. Engineering is separate." },
                      { q: "Is shipping free?", a: "Yes — free shipping on domestic US orders once your pre-order ships." },
                    ]
                  : isGators
                    ? [
                        { q: "What is The Gators?", a: "A comfort clog named for the alligator — closed toe, open back, thick cushioned platform, and easy slip-on wear for all-day comfort. Soft multi-density TPU, never hard plastic." },
                        { q: "What colors are available?", a: "Black, White, and Alien Green. Grab your size while pairs last." },
                        { q: "How much do they cost?", a: "$100 per pair." },
                        { q: "Are they true to size?", a: "Yes — use Men's, Women's, or Kids' sizing and pick your usual US size for a comfortable clog fit." },
                        { q: "How long does production take?", a: "Printed to order in about 1–2 days, then ships the next business day." },
                        { q: "Is shipping free?", a: "Yes — free shipping on domestic US orders." },
                      ]
                    : [
                        { q: "What are Recovery Air Slides?", a: "Voronyz Recovery Air Slides are one-piece 3D-printed slides with a foamed TPU lattice from sole to strap — lightweight 3D-printed footwear made to order at voronyz.com." },
                        { q: "What colors are available?", a: "Black, White, and Alien Green." },
                        { q: "Are they hard plastic?", a: "No. Soft, flexible multi-density TPU lattice — never hard plastic." },
                        { q: "What if my size doesn't fit?", a: "Easy size exchanges. They're designed to fit and feel extremely comfortable." },
                        { q: "Are they waterproof?", a: "Yes. 100% waterproof. Throw them in your washer to clean!" },
                        { q: "How long does production take?", a: "Each pair is 3D-printed to order in about a day, then ships the next business day." },
                      ];

  const faqSchema = faqPageJsonLd(faqItems);

  return (
    <FilamentPageFrame enabled={isFilament} initialKey={FILAMENT_DEFAULT_COLOR}>
    <div className="bg-texture-white">
      <JsonLd data={productSchema} />
      {faqSchema ? <JsonLd data={faqSchema} /> : null}
      <div className="mx-auto w-full max-w-[1500px] pt-3 pb-12 lg:pt-5 lg:px-6">
        <div className="mb-3 lg:mb-5 px-4 sm:px-6 lg:px-0">
          <Link
            href={shopHref}
            className="inline-flex items-center gap-2 text-sm text-neutral-500 hover:text-neutral-900 transition-colors"
          >
            <span className="inline-flex items-center justify-center rounded-full p-1.5 ring-1 ring-black/10 hover:bg-black/5 bg-white">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </span>
            {shopLabel}
          </Link>
        </div>

        {isFilament ? <FilamentMaterialFilters /> : null}

        {/* Gallery-first retail layout: large photos lead, buy box sits beside */}
        <PdpGalleryBuyBox
          media={galleryMedia}
          colorImages={
            isFilament
              ? filamentImagesByVariant()
              : isStlFiles
                ? stlFilesColorImages()
                : showroomColorImagesForProduct(slug) ??
                  (isSlipOns ? slipOnsColorImages() : apparelColorImages)
          }
          colorMedia={
            isStlFiles
              ? Object.fromEntries(
                  STL_SHOE_FILES.map((shoe) => {
                    const pack = STL_SHOE_MEDIA[shoe.id];
                    const alt = `Voronyz ${shoe.name} — 3D-printed footwear STL file`;
                    const items: Array<{
                      type: "image" | "video" | "spin360";
                      src: string;
                      alt?: string;
                      poster?: string;
                      spin360?: typeof V3_SLIDES_360;
                    }> = (pack?.images ?? []).map((src) => ({
                      type: "image" as const,
                      src,
                      alt,
                    }));
                    for (const video of pack?.videos ?? []) {
                      items.push({
                        type: "video",
                        src: video.src,
                        poster: video.poster,
                        alt: `Voronyz ${shoe.name} video`,
                      });
                    }
                    // 360 closes the gallery — after stills + motion clips.
                    if (pack?.spin360) {
                      items.push({
                        type: "spin360",
                        src: spin360FrameSrc(pack.spin360, 0),
                        alt: `Voronyz ${shoe.name} 360° view`,
                        spin360: pack.spin360,
                      });
                    }
                    return [shoe.id, items];
                  }),
                )
              : undefined
          }
          leadWhiteSlipOns={isSlipOns}
          fit={isFootwearSlug(slug) || isCelticMist || isStlFiles || isFilament ? "contain" : "cover"}
          galleryClassName="[&>div:first-of-type]:rounded-none sm:[&>div:first-of-type]:rounded-2xl lg:[&>div:first-of-type]:rounded-3xl [&>div:first-of-type]:ring-0 sm:[&>div:first-of-type]:ring-1"
          addToCartProps={{
            variants: product.variants,
            primaryColors: isFilament
              ? [...FILAMENT_PRIMARY_COLORS]
              : isTrailMix
                ? trailMixColors
                : isFootwearSlug(slug)
                  ? // Live footwear: Black / White / Alien Green only — never show Pink/Tan chips.
                    [...FOOTWEAR_PRIMARY_COLORS]
                  : (product.primaryColors as string[]),
            productPriceCents: product.priceCents,
            ...(isDragonfly && {
              secondaryColors: (product.secondaryColors as string[]).filter(c => c.toLowerCase() !== "#007fff"),
              secondaryLabel: "Lace Color",
            }),
            ...(isTrailMix && {
              hideSizeSelector: true,
              soldOut: true,
              flavorOptions: TRAIL_MIX_FLAVORS,
            }),
            ...(isCelticMist && {
              useCatalogSizes: true,
              hideColorSelector: true,
              sizePriceCents: { ...CELTIC_MIST_SIZE_PRICE_CENTS },
            }),
            ...(isFilament && {
              hideSizeSelector: true,
              soldOut: filamentIsSoldOut,
              compareAtCents: FILAMENT_COMPARE_AT_CENTS,
              filamentMaterials: FILAMENT_MATERIALS.map((material) => ({
                id: material.id,
                label: material.label,
                colors: material.colors.map((color) => ({
                  id: color.id,
                  label: color.label,
                  swatch: color.swatch,
                })),
              })),
            }),
            ...(isStlFiles && {
              hideSizeSelector: true,
              hideColorSelector: true,
              soldOutLabel: "Out of Stock",
              flavorLabel: "Shoe",
              flavorOptions: STL_SHOE_FILES.map((shoe) => ({
                id: shoe.id,
                label: shoe.name,
                description: shoe.file ? "$1 file" : "Out of stock",
              })),
            }),
            ...(isApparel && {
              useCatalogSizes: true,
              preOrder: Boolean(apparelItem?.comingSoon),
              hideSizeSelector: apparelItem?.sizes.length === 1,
              unavailableColors: apparelItem?.outOfStockColors ?? [],
              unavailableSizes: apparelItem ? apparelUnavailableSizes(apparelItem) : [],
              sizePriceCents: apparelItem?.sizePriceCents ?? {},
            }),
            sizes: product.sizes as string[],
            productName: displayName,
            productDescription: displayDescription,
            coverImage: (images[0] as string) || defaultImages[0],
            productSlug: slug,
          }}
          footer={
            <div className="flex items-center gap-4 text-xs text-neutral-500">
              <Link href={shopHref} className="underline hover:no-underline">← {shopLabel}</Link>
              {!isTrailMix && !(isApparel && apparelItem?.comingSoon) && (
                <span className="inline-flex items-center gap-1 text-emerald-600 font-medium">
                  <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  {isStlFiles ? "Digital file" : "Free US shipping"}
                </span>
              )}
              {isApparel && apparelItem?.comingSoon && (
                <span className="inline-flex items-center gap-1 text-neutral-600 font-medium">
                  Pre-order · ships when ready
                </span>
              )}
            </div>
          }
        >
          <div className="space-y-3">
            <h1 className="text-2xl sm:text-3xl font-semibold text-neutral-900 tracking-tight leading-tight">
              {displayName}
            </h1>
            {productBadges}
            {isFilament ? (
              <FilamentMaterialDescription />
            ) : displayDescription ? (
              <p className="footwear-description">
                {displayDescription}
              </p>
            ) : null}
          </div>
        </PdpGalleryBuyBox>
      </div>

      <div className="container pb-12">
        {isFilament ? <FilamentPrintSettings /> : null}
        {!isFilament && (
        <div className="mt-10 overflow-hidden rounded-3xl ring-1 ring-black/5 bg-white">
          <div className="bg-black text-white px-6 py-4 text-sm font-medium">
            {isDragonfly
              ? "Crafted for you"
              : isSlipOns
                ? "Print + finish"
                : isTrailMix
                    ? "Collaborative"
                    : isCelticMist
                      ? CELTIC_MIST_BRAND
                    : isApparel
                      ? "Apparel"
                      : isGators
                        ? "Comfort clog"
                        : isFilament
                          ? "Print settings"
                          : isStlFiles
                            ? "STL file"
                          : "How it's made"}
          </div>
          <div className="px-6 py-5 text-neutral-700 leading-relaxed">
            {(isDragonfly
              ? "3D-printed with our TPU lattice for a springy feel, a breathable upper, and your choice of lace color."
              : isSlipOns
              ? "Printed in one piece per colorway, then finished for flex and daily wear."
              : isTrailMix
              ? TRAIL_MIX_HOW_ITS_MADE
              : isCelticMist
              ? celticMist!.howItsMade
              : apparelItem?.slug === "voronyz-oversized-tee"
              ? "Cut oversized on purpose — soft hand-feel, roomy through the body and sleeves."
              : apparelItem?.slug === "voronyz-core-hoodie"
              ? "Heavyweight fleece with a clean, modern cut. Swipe to the second photo for the back."
              : isApparel && apparelItem?.comingSoon
              ? "Pay now to join the waitlist. We ship when the drop arrives."
              : isApparel
              ? "Soft hand-feel and clean fits."
              : isGators
              ? GATORS_HOW_ITS_MADE
              : isStlFiles
              ? STL_FILES_HOW_ITS_MADE
              : V3_SLIDES_HOW_ITS_MADE)}
          </div>
        </div>
        )}

        {faqItems.length > 0 && (
        <div className="mt-12">
          <h2 className="text-lg font-semibold text-neutral-900 mb-4">FAQs</h2>
          <FAQ items={faqItems} />
        </div>
        )}
      </div>
    </div>
    </FilamentPageFrame>
  );
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;

  // Static metadata for known products — titles lead with Voronyz.
  if (slug === "dragonfly") {
    return pdpMetadata({
      titleName: "The Dragonfly's — 3D Printed Shoes",
      description:
        "Voronyz The Dragonfly's — lightweight 3D printed shoes with TPU lattice soles and interchangeable laces. Shop 3D-printed sneakers at voronyz.com. $160.",
      images: ["/products/dragonfly/InShot_20260212_153903491.jpg"],
      slug,
    });
  }

  if (slug === "slip-ons") {
    return pdpMetadata({
      titleName: "Slip Ons — 3D Printed Shoes",
      description: `Voronyz Slip Ons — minimal 3D printed shoes with a flexible TPU lattice sole. Shop at voronyz.com. $${SLIP_ONS_PRICE_CENTS / 100}.`,
      images: ["/products/slip-ons/InShot_20260405_203151152.jpg"],
      slug,
    });
  }

  if (slug === "v3-slides") {
    return pdpMetadata({
      titleName: "Recovery Air Slides — 3D-Printed One-Piece Lattice Slides",
      description: V3_SLIDES_META_DESCRIPTION,
      images: [...V3_SLIDES_IMAGES],
      slug,
    });
  }

  if (slug === TRAIL_MIX_SLUG) {
    return pdpMetadata({
      titleName: TRAIL_MIX_NAME,
      description: TRAIL_MIX_DESCRIPTION,
      images: [TRAIL_MIX_THUMBNAIL_URL],
      slug,
    });
  }

  const celticMistMeta = getCelticMistProduct(slug);
  if (celticMistMeta) {
    return pdpMetadata({
      titleName: celticMistMeta.name,
      description: celticMistMeta.metaDescription,
      images: [celticMistMeta.thumbnail],
      slug,
    });
  }

  if (slug === GATORS_SLUG) {
    return pdpMetadata({
      titleName: `${GATORS_NAME} — 3D Printed Clogs`,
      description:
        "Voronyz The Gators — 3D printed clogs with soft multi-density TPU cushioning. Comfort clog footwear made to order at voronyz.com. $100.",
      images: [GATORS_THUMBNAIL_URL],
      slug,
    });
  }

  if (slug === FILAMENT_SLUG) {
    return pdpMetadata({
      titleName: FILAMENT_NAME,
      description: FILAMENT_DESCRIPTION,
      images: [FILAMENT_THUMBNAIL_URL, ...FILAMENT_IMAGES],
      slug,
    });
  }

  if (slug === STL_FILES_SLUG) {
    return pdpMetadata({
      titleName: "3D Printed Shoes STL Files — Printable Footwear $1",
      description:
        "Buy printable footwear STL files for Voronyz 3D printed shoes — Recovery Air Slides, Slip-Ons, Dragonflies, Apocalypse Boots, Alien Runners. Each 3D printed shoes STL is $1. TPU lattice footwear files.",
      images: [STL_FILES_THUMBNAIL_URL, STL_FILES_ALT_IMAGE_URL],
      slug,
    });
  }


  const apparelMeta = getApparelItem(slug);
  if (apparelMeta) {
    return pdpMetadata({
      titleName: apparelMeta.name,
      description: apparelMeta.description,
      images: getApparelImages(apparelMeta),
      slug,
    });
  }

  try {
    const product = await prisma.product.findUnique({ where: { slug } });
    if (product) {
      return pdpMetadata({
        titleName: product.name,
        description: product.description,
        images:
          (product.images as string[] | null) ?? [...V3_SLIDES_IMAGES],
        slug,
      });
    }
  } catch {}
  return pdpMetadata({
    titleName: "Recovery Air Slides — 3D-Printed One-Piece Lattice Slides",
    description: V3_SLIDES_META_DESCRIPTION,
    images: [...V3_SLIDES_IMAGES],
    slug: "v3-slides",
  });
}


