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
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Metadata } from "next";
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
  CELTIC_MIST_LIFESTYLE_SHOES,
  CELTIC_MIST_PDP_POSITIONING,
  CELTIC_MIST_SIZE_PRICE_CENTS,
  CELTIC_MIST_SLUGS,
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
import StlMakerLibrary from "@/components/products/StlMakerLibrary";
import { isAccessorySlug, isApparelSlug, isFootwearSlug, isHealthSlug } from "@/lib/productCategories";
import { FOOTWEAR_PRIMARY_COLORS } from "@/lib/footwearColors";
import { showroomColorImagesForProduct } from "@/lib/showroom";
import {
  ALIEN_RUNNERS_DESCRIPTION,
  ALIEN_RUNNERS_SHOWROOM_IMAGES,
  APOCALYPSE_BOOTS_DESCRIPTION,
  APOCALYPSE_BOOTS_META_DESCRIPTION,
  APOCALYPSE_BOOTS_SHOWROOM_IMAGES,
  DRAGONFLY_DESCRIPTION,
  DRAGONFLY_SHOWROOM_IMAGES,
  LOAFERS_DESCRIPTION,
  LOAFERS_HOW_ITS_MADE,
  LOAFERS_META_DESCRIPTION,
  LOAFERS_NAME,
  LOAFERS_SHOWROOM_IMAGES,
  LOAFERS_SLUG,
  RECOVERY_AIR_SLIDES_NAME,
  RECOVERY_AIR_SLIDES_SEO_NAME,
  SLIP_ONS_DESCRIPTION,
  SLIP_ONS_PRICE_CENTS,
  SLIP_ONS_SHOWROOM_IMAGES,
  SPORT_CLOGS_NAME,
  T_REXES_COMING_SOON,
  T_REXES_DESCRIPTION,
  T_REXES_HOW_ITS_MADE,
  T_REXES_NAME,
  T_REXES_SHOWROOM_IMAGES,
  T_REXES_SLUG,
  V3_SLIDES_DESCRIPTION,
  V3_SLIDES_FIT_COMFORT,
  V3_SLIDES_HERO_IMAGE,
  V3_SLIDES_HOW_ITS_MADE,
  V3_SLIDES_IMAGES,
  V3_SLIDES_META_DESCRIPTION,
  footwearShowroomImageAlt,
  alienRunnersCatalogProduct,
  apocalypseBootsCatalogProduct,
  dragonflyCatalogProduct,
  FOOTWEAR_SLUGS,
  loafersCatalogProduct,
  slipOnsCatalogProduct,
  slipOnsColorImages,
  tRexesCatalogProduct,
  v3SlidesCatalogProduct,
} from "@/lib/footwear";
import {
  APPAREL_CATALOG,
  apparelCatalogProduct,
  apparelImageAlt,
  apparelProductShopHref,
  apparelProductShopLabel,
  apparelUnavailableSizes,
  getApparelItem,
  getApparelImages,
  getApparelImagesForColor,
  isObsoleteApparelSlug,
  withCatalogListPrices,
} from "@/lib/apparel";
import { redirect } from "next/navigation";
import JsonLd from "@/components/seo/JsonLd";
import { brandDescription, brandTitle, productJsonLd } from "@/lib/seo";
import {
  V3_SLIDES_360,
  dragonflies360ForColor,
  spin360FrameSrc,
  type Spin360Config,
} from "@/lib/spin360";

/**
 * Statically generate every known PDP so client navigations from showroom /
 * footwear / apparel cards are instant (prefetched RSC payloads). Live stock
 * still refreshes via ISR — never block the first paint on ensureCatalogProducts.
 */
export const revalidate = 60;

export function generateStaticParams() {
  const slugs = new Set<string>([
    ...FOOTWEAR_SLUGS,
    ...APPAREL_CATALOG.map((item) => item.slug),
    ...CELTIC_MIST_SLUGS,
    FILAMENT_SLUG,
    STL_FILES_SLUG,
    GATORS_SLUG,
    TRAIL_MIX_SLUG,
  ]);
  return Array.from(slugs).map((slug) => ({ slug }));
}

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
    alt: footwearShowroomImageAlt(src, args.titleName),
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

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  // Color/primary deep-links are read client-side in PdpGalleryBuyBox so this
  // route stays statically generated + prefetchable (no server searchParams).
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
  // Catalog-first: never block navigation on ensureCatalogProducts / DB seed.
  // Prisma enrich is best-effort for live stock; ISR refreshes within revalidate.
  function catalogProductForSlug(productSlug: string): ProductWithVariants | null {
    const apparel = getApparelItem(productSlug);
    if (apparel) return apparelCatalogProduct(apparel);
    if (productSlug === "v3-slides") return v3SlidesCatalogProduct();
    if (productSlug === "slip-ons") return slipOnsCatalogProduct();
    if (productSlug === "dragonfly") return dragonflyCatalogProduct();
    if (productSlug === "apocalypse-boots") return apocalypseBootsCatalogProduct();
    if (productSlug === "alien-runners") return alienRunnersCatalogProduct();
    if (productSlug === T_REXES_SLUG) return tRexesCatalogProduct();
    if (productSlug === LOAFERS_SLUG) return loafersCatalogProduct();
    if (productSlug === STL_FILES_SLUG) return stlFilesCatalogProduct();
    if (productSlug === GATORS_SLUG) return gatorsCatalogProduct();
    if (isCelticMistSlug(productSlug)) {
      return celticMistCatalogProduct(productSlug as CelticMistSlug);
    }
    if (productSlug === FILAMENT_SLUG) return filamentCatalogProduct();
    return null;
  }

  let product: ProductWithVariants | null = catalogProductForSlug(slug);
  try {
    const dbProduct = (await prisma.product.findUnique({
      where: { slug },
      include: {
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
    })) as ProductWithVariants | null;
    if (dbProduct) {
      // Keep DB ids/stock, but catalog list price wins so PDP / JSON-LD never
      // stick on a stale `product.priceCents` (apparel $20 after #647).
      product = withCatalogListPrices(dbProduct, product);
    }
  } catch (error) {
    console.error(`Failed to load product "${slug}" from DB (using catalog):`, error);
  }
  if (!product) {
    return (
      <div className="studio-white-page bg-[#FFFFFF]">
        <div className="container py-12 text-center">
          <h1 className="text-2xl font-semibold text-neutral-900 mb-4">Something went wrong</h1>
          <p className="text-neutral-600 mb-6">We couldn&apos;t load this product right now. Please try again later.</p>
          <Link href="/products" className="inline-flex items-center justify-center rounded-[2px] bg-black text-white px-6 py-3 text-sm font-medium hover:bg-neutral-800">
            Back to Shop
          </Link>
        </div>
      </div>
    );
  }
  if (slug === STL_FILES_SLUG) product = stlFilesCatalogProduct();

  // Bisque is hidden on live footwear chips — skip the order-scan stock pass
  // so PDP clicks never wait on getTanFootwearRemaining.

  const isDragonfly = slug === "dragonfly";
  const isSlipOns = slug === "slip-ons";
  const isApocalypseBoots = slug === "apocalypse-boots";
  const isAlienRunners = slug === "alien-runners";
  const isTRexes = slug === T_REXES_SLUG;
  const isLoafers = slug === LOAFERS_SLUG;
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
  const showroomColorImages = showroomColorImagesForProduct(slug);
  const pdpColorImages =
    isFilament
      ? filamentImagesByVariant()
      : isStlFiles
        ? stlFilesColorImages()
        : showroomColorImages ??
          (isSlipOns ? slipOnsColorImages() : apparelColorImages);
  // Recovery Air Slides: side-view hero first; 360 viewer is appended at the end.
  // Color deep-links are applied client-side from ?color= / ?primary=.
  const defaultImages = [...V3_SLIDES_IMAGES];
  const dragonflyImages = [...DRAGONFLY_SHOWROOM_IMAGES];
  const slipOnsImages = [...SLIP_ONS_SHOWROOM_IMAGES];
  const apocalypseBootsImages = [...APOCALYPSE_BOOTS_SHOWROOM_IMAGES];
  const alienRunnersImages = [...ALIEN_RUNNERS_SHOWROOM_IMAGES];
  const tRexesImages = [...T_REXES_SHOWROOM_IMAGES];
  const loafersImages = [...LOAFERS_SHOWROOM_IMAGES];
  const images = slug === "v3-slides"
    ? defaultImages
    : slug === "dragonfly"
    ? dragonflyImages
    : slug === "slip-ons"
    ? slipOnsImages
    : slug === "apocalypse-boots"
    ? apocalypseBootsImages
    : slug === "alien-runners"
    ? alienRunnersImages
    : slug === T_REXES_SLUG
    ? tRexesImages
    : slug === LOAFERS_SLUG
    ? loafersImages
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
  const galleryProductName =
    slug === "v3-slides"
      ? RECOVERY_AIR_SLIDES_NAME
      : slug === "slip-ons"
        ? SPORT_CLOGS_NAME
        : slug === T_REXES_SLUG
          ? T_REXES_NAME
          : slug === LOAFERS_SLUG
            ? LOAFERS_NAME
            : product.name.replace(/^Voronyz\s+/i, "");
  const galleryMedia: Media[] = images.map((src) => ({
    type: "image" as const,
    src,
    alt: isApparel
      ? apparelImageAlt(src, galleryProductName)
      : footwearShowroomImageAlt(src, galleryProductName),
  }));
  // Sport Clogs stay pure white studio stills only — no beige lifestyle video.
  if (slug === "dragonfly") {
    // Lifestyle: full uncropped mist bottle spraying Dragonflies (object-contain).
    galleryMedia.push({
      type: "image",
      src: CELTIC_MIST_LIFESTYLE_SHOES.split("?")[0]!,
      alt: "Celtic Mist Emerald Rain mist bottle spraying Voronyz Dragonflies — full uncropped scene",
    });
    // Last gallery slot — side-lateral hero leads; 24-frame turntable closes the set.
    const spinConfig = dragonflies360ForColor(undefined);
    galleryMedia.push({
      type: "spin360",
      src: spin360FrameSrc(spinConfig, 0),
      alt: "Voronyz Dragonflies 360° view — drag to spin 3D-printed lattice sneakers",
      spin360: spinConfig,
    });
  }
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
  const displayName = isSlipOns
      ? SPORT_CLOGS_NAME
      : isTRexes
      ? T_REXES_NAME
      : isLoafers
      ? LOAFERS_NAME
      : isTrailMix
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
    : slug === "apocalypse-boots"
    ? APOCALYPSE_BOOTS_DESCRIPTION
    : slug === "alien-runners"
    ? ALIEN_RUNNERS_DESCRIPTION
    : isTRexes
    ? T_REXES_DESCRIPTION
    : isLoafers
    ? LOAFERS_DESCRIPTION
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
    !(isTRexes && T_REXES_COMING_SOON) &&
    product.variants.some((v) => v.stock > 0);
  // Default JSON-LD SKU to the Black variant (canonical default color).
  const blackSku =
    product.variants.find(
      (v) => (v.color || "").trim().toLowerCase() === "black" && v.sku
    )?.sku || null;
  const primarySku =
    blackSku ||
    product.variants.find((v) => v.stock > 0)?.sku ||
    product.variants[0]?.sku ||
    slug;
  const schemaName = (() => {
    if (slug === "v3-slides") return RECOVERY_AIR_SLIDES_SEO_NAME;
    if (isSlipOns) return `Voronyz ${SPORT_CLOGS_NAME}`;
    if (isDragonfly) return "Voronyz Dragonflies";
    if (isApocalypseBoots) return "Voronyz Apocalypse Boots";
    if (isAlienRunners) return "Voronyz Alien Runners";
    if (isFilament) return `Voronyz ${FILAMENT_NAME}`;
    if (isStlFiles) return `Voronyz ${STL_FILES_NAME}`;
    if (isGators) return `Voronyz ${GATORS_NAME}`;
    if (isCelticMist) return `Voronyz ${displayName}`;
    if (apparelItem) return `Voronyz ${apparelItem.name}`;
    if (/^voronyz\b/i.test(displayName)) return displayName;
    return `Voronyz ${displayName}`;
  })();
  const productSchema = productJsonLd({
    name: schemaName,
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
        <span className="rounded-[2px] bg-neutral-900 px-3 py-1 text-xs font-semibold text-white">
          Sold Out
        </span>
      ) : isTRexes && T_REXES_COMING_SOON ? (
        <span className="rounded-[2px] bg-neutral-900 px-3 py-1 text-xs font-semibold text-white">
          Coming soon
        </span>
      ) : isApparel && apparelItem?.comingSoon ? (
        <span className="rounded-[2px] bg-neutral-900 px-3 py-1 text-xs font-semibold text-white">
          Pre-order
        </span>
      ) : (
        <span
          className="inline-flex items-center gap-1.5 rounded-[2px] border px-3 py-1 text-xs font-medium bg-emerald-50 border-emerald-200 text-emerald-700"
          style={
            isApparel
              ? { backgroundColor: "#ecfdf5", borderColor: "#a7f3d0", color: "#047857" }
              : undefined
          }
        >
          <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0H21M3.375 14.25V3.375c0-.621.504-1.125 1.125-1.125h9.75c.621 0 1.125.504 1.125 1.125v3.026M14.25 6.375h3.223c.398 0 .78.158 1.061.44l2.777 2.778a1.5 1.5 0 01.44 1.06V14.25m-8.25 0h8.25" />
          </svg>
          {isStlFiles ? "Digital file" : "Free US shipping"}
        </span>
      )}

      {isFilament && (
        <>
          <span className="rounded-[2px] bg-black/5 px-3 py-1 text-xs text-neutral-700">1kg · 1.75mm</span>
          <span className="rounded-[2px] bg-black/5 px-3 py-1 text-xs text-neutral-700">TPU 90A, TPU Air, or PLA</span>
        </>
      )}
      {isStlFiles && (
        <>
          <span className="rounded-[2px] bg-black/5 px-3 py-1 text-xs text-neutral-700">STL / 3MF</span>
          <span className="rounded-[2px] bg-black/5 px-3 py-1 text-xs text-neutral-700">TPU 90A</span>
          <span className="rounded-[2px] bg-black/5 px-3 py-1 text-xs text-neutral-700">Build-plate only</span>
          <span className="rounded-[2px] bg-black/5 px-3 py-1 text-xs text-neutral-700">$10 Instant download</span>
        </>
      )}
      {isGators && (
        <span className="rounded-[2px] bg-amber-600 px-3 py-1 text-xs font-semibold text-white">
          Low Stock
        </span>
      )}
      {isCelticMist && celticMist && (
        <>
          <span className="rounded-[2px] bg-black/5 px-3 py-1 text-xs text-neutral-700">{CELTIC_MIST_BRAND}</span>
          <span className="rounded-[2px] bg-black/5 px-3 py-1 text-xs text-neutral-700">{CELTIC_MIST_PDP_POSITIONING}</span>
          <span className="rounded-[2px] bg-black/5 px-3 py-1 text-xs text-neutral-700">{celticMist.noteLabel}</span>
          <span className="rounded-[2px] bg-black/5 px-3 py-1 text-xs text-neutral-700">Buy 2, Get 1 Free</span>
        </>
      )}
      {!isTrailMix && !isApparel && !isFilament && !isStlFiles && !isCelticMist && !(isTRexes && T_REXES_COMING_SOON) && (
        <span className="rounded-[2px] bg-black/5 px-3 py-1 text-xs text-neutral-700">
          Made to order in &lt;2 days
        </span>
      )}
      {!isTrailMix && !isApparel && !isFilament && !isStlFiles && !isCelticMist && !(isTRexes && T_REXES_COMING_SOON) && (
        <span className="rounded-[2px] bg-black/5 px-3 py-1 text-xs text-neutral-700">500 miles or 2 years</span>
      )}
      {isTRexes && (
        <span className="rounded-[2px] bg-black/5 px-3 py-1 text-xs text-neutral-700">3D-printed TPU clog/mule</span>
      )}
      {isTrailMix && (
        <span className="rounded-[2px] bg-black/5 px-3 py-1 text-xs text-neutral-700">3 flavors</span>
      )}
      {isGators && (
        <span className="rounded-[2px] bg-black/5 px-3 py-1 text-xs text-neutral-700">Comfort clog</span>
      )}
      {isDragonfly && (
        <span className="rounded-[2px] bg-black/5 px-3 py-1 text-xs text-neutral-700">Custom lace colors</span>
      )}
      {isSlipOns && (
        <span className="rounded-[2px] bg-black/5 px-3 py-1 text-xs text-neutral-700">Single-tone upper</span>
      )}
    </div>
  );

  return (
    <FilamentPageFrame enabled={isFilament} initialKey={FILAMENT_DEFAULT_COLOR}>
    <div
      className={`bg-texture-white relative${
        isFootwearSlug(slug) || isStlFiles || isApparel || isCelticMist || isTrailMix || isFilament
          ? " footwear-pdp-surface"
          : ""
      }`}
      {...(isFootwearSlug(slug) || isStlFiles || isApparel || isCelticMist || isTrailMix || isFilament
        ? { "data-footwear-white-stage": "" }
        : {})}
    >
      {(isFootwearSlug(slug) || isStlFiles || isApparel || isCelticMist || isTrailMix || isFilament) ? (
        <div className="tech-grid tech-grid--arch pointer-events-none absolute inset-0" aria-hidden />
      ) : null}
      <JsonLd data={productSchema} />
      <div
        className={`relative z-[1] mx-auto w-full max-w-[1500px] pt-3 lg:pt-5 lg:px-6 ${
          isFootwearSlug(slug)
            ? "pb-12 max-md:pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))]"
            : "pb-12"
        }`}
      >
        <div className="mb-3 lg:mb-5 px-4 sm:px-6 lg:px-0">
          <Link
            href={shopHref}
            className="inline-flex items-center gap-2 text-sm text-neutral-500 hover:text-neutral-900 transition-colors"
          >
            <span className="inline-flex items-center justify-center rounded-[2px] p-1.5 ring-1 ring-black/10 hover:bg-black/5 bg-white">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </span>
            {shopLabel}
          </Link>
        </div>

        {isFilament ? <FilamentMaterialFilters /> : null}

        {/* Gallery-first retail layout: large photos lead, buy box sits beside.
            STL: detail mounts first so card deep-links (#stl-detail) land in view.
            Suspense: PdpGalleryBuyBox reads ?color= / ?primary= via useSearchParams. */}
        <div id={isStlFiles ? "stl-detail" : undefined}>
        <Suspense
          fallback={
            <div className="grid min-h-[28rem] place-items-center rounded-[2px] bg-white ring-1 ring-black/10">
              <span className="text-sm text-neutral-500">Loading product…</span>
            </div>
          }
        >
        <PdpGalleryBuyBox
          media={galleryMedia}
          colorImages={pdpColorImages}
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
          fit={
            isFootwearSlug(slug) || isCelticMist || isStlFiles || isFilament || isApparel
              ? "contain"
              : "cover"
          }
          galleryClassName="[&>div:first-of-type]:rounded-[2px] [&>div:first-of-type]:ring-1 [&>div:first-of-type]:ring-black/5"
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
              // Lace chips match body colors — Black / White / Alien Green only.
              secondaryColors: [...FOOTWEAR_PRIMARY_COLORS],
              secondaryLabel: "Lace Color",
            }),
            ...(isTrailMix && {
              hideSizeSelector: true,
              soldOut: true,
              flavorOptions: TRAIL_MIX_FLAVORS,
            }),
            ...(isTRexes && T_REXES_COMING_SOON && {
              soldOut: true,
              soldOutLabel: "Coming soon",
              hidePrice: true,
              hideSizeSelector: true,
              allowOutOfStockColorPreview: true,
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
                description: shoe.file ? "$10 file" : "Out of stock",
              })),
            }),
            ...(isApparel && {
              useCatalogSizes: true,
              useSquareSizeButtons: true,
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
            <div className="flex min-h-5 items-center gap-4 text-xs text-neutral-500">
              <Link href={shopHref} className="underline hover:no-underline">← {shopLabel}</Link>
              {!isTrailMix && !(isApparel && apparelItem?.comingSoon) && !(isTRexes && T_REXES_COMING_SOON) && (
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
              {isTRexes && T_REXES_COMING_SOON && (
                <span className="inline-flex items-center gap-1 text-neutral-600 font-medium">
                  Coming soon
                </span>
              )}
            </div>
          }
        >
          <div className="min-h-[5.5rem] space-y-3">
            <h1
              className={
                isApparel
                  ? "pdp-product-title text-2xl sm:text-3xl text-neutral-900 leading-tight"
                  : "text-2xl sm:text-3xl font-semibold text-neutral-900 tracking-tight leading-tight"
              }
            >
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
        </Suspense>
        </div>

        {isStlFiles ? (
          <div className="mt-10 px-4 sm:px-6 lg:mt-12 lg:px-0">
            <Suspense fallback={null}>
              <StlMakerLibrary />
            </Suspense>
          </div>
        ) : null}
      </div>

      <div className="container pb-12">
        {isFilament ? <FilamentPrintSettings /> : null}
        {!isFilament && (
        <div
          className={`mt-10 overflow-hidden rounded-[2px] ring-1 ring-black/10 bg-[#FFFFFF] ${
            isCelticMist ? "border border-neutral-200" : ""
          }`}
        >
          <div
            className={`px-6 py-4 text-sm font-medium ${
              isCelticMist
                ? "bg-[#FFFFFF] text-[#111111] border-b border-neutral-200"
                : "bg-black text-white"
            }`}
          >
            {isDragonfly
              ? "Crafted for you"
              : isSlipOns
                ? "Print + finish"
                : isTrailMix
                    ? "Collaborative"
                    : isCelticMist
                      ? `${CELTIC_MIST_BRAND} — Footwear disinfectant`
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
          <div
            className={`px-6 py-5 leading-relaxed ${
              isCelticMist ? "text-[#111111]" : "text-neutral-700"
            }`}
          >
            {(isDragonfly
              ? "3D-printed with our TPU lattice for a springy feel, a breathable upper, and your choice of lace color."
              : isSlipOns
              ? "Printed in foamed TPU, then finished for flex, fit, and daily wear."
              : slug === "apocalypse-boots"
              ? "3D-printed in durable TPU with scale texture and a supportive boot silhouette — finished for hard miles."
              : slug === "alien-runners"
              ? "3D-printed in foamed TPU with a smooth clog profile and soft lattice underfoot — finished for all-day glide."
              : isTRexes
              ? T_REXES_HOW_ITS_MADE
              : isLoafers
              ? LOAFERS_HOW_ITS_MADE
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

        {!isFilament && (
        <div
          className="mt-12 max-md:scroll-mt-24 max-md:scroll-mb-24 max-md:pb-24"
          data-pdp-faq=""
        >
          <h2 className="text-lg font-semibold text-neutral-900 mb-4">FAQs</h2>
          <FAQ
            items={isStlFiles ? [
              { q: "What do I get?", a: "The print file for the shoe you select — Recovery Air Slides, Sport Clogs, Dragonflies, Apocalypse Boots, or Alien Runners. Each $10 download includes the files you need to slice and print." },
              { q: "How do I download it?", a: "After checkout, the confirmation page has a download button for the shoe you bought." },
              { q: "What filament should I use?", a: "TPU-90A, the same material we print footwear with. We sell it on Engineering." },
              { q: "How much is it?", a: "$10 per printable footwear STL file. Another shoe is another $10. No shipping — it's a digital download for 3D printed shoes." },
              { q: "Why $10?", a: "Most footwear brands lock their engineering away. We'd rather open the files and let anyone with a printer test real TPU lattice shoes — more builders printing means better 3D printed footwear for everyone." },
            ] : isDragonfly ? [
              { q: "What colors are available?", a: "Black, White, and Alien Green for the body and laces." },
              { q: "Are they true to size?", a: "Yes — we offer Men's, Women's, and Kids' sizing. They're designed for a comfortable, snug fit right out of the box." },
              { q: "How long does production take?", a: "Each pair is 3D-printed to order. Production takes about 1-2 days, then ships out next business day." },
              { q: "Is shipping really free?", a: "Yes! We offer free shipping on all domestic US orders. No minimum purchase required. We currently only ship within the US." },
              { q: "Can I wash them?", a: "Absolutely. The lattice sole and upper are fully washable — toss them in the washer on a gentle cycle." },
            ] : isSlipOns ? [
              { q: "What colors can I order?", a: "Black, White, and Alien Green. Each pair is one solid body color." },
              { q: "Are they true to size?", a: "Use the Men's / Women's / Kids' toggles and the size guide on the product page to pick your usual US size. With all that cushioning, if you're a half size, we recommend sizing up." },
              { q: "How long does production take?", a: "About 1–2 days to print, then we ship the next business day." },
            ] : isTrailMix ? [
              { q: "What flavors are available?", a: "Wild Berry, Super Protein, and Chocolate — all currently sold out." },
              { q: "Does it come in sizes?", a: "No sizes — choose a flavor instead." },
              { q: "How much does it cost?", a: "$60 per bag when back in stock." },
              { q: "When will it restock?", a: "We're restocking the next batch soon. Check back on Collaborative." },
            ] : isCelticMist && celticMist ? [
              { q: "What is Celtic Mist?", a: `${celticMist.note} Celtic Mist is a footwear disinfectant and antibacterial mist from our partner brand — made for shoes, bags, body, and everyday spaces.` },
              { q: "Does it work with shoes?", a: "Yes — spray lightly from 6–8 in. onto shoes, sneakers, slides, and gym shoes. Not for leather, silk, or delicate finishes. Spot-test first." },
              { q: "How do I use it?", a: "Shake well before each use. Spray lightly from 6–8 in. onto shoes, clothes, and belongings, then allow to dry. Spot-test skin and fabric first." },
              { q: "What sizes and prices?", a: "2 fl oz for $9.50 and 4 fl oz for $14.50 — matching Celtic Mist’s shop. Buy 2, Get 1 Free on any 3 bottles of the same size (mix and match scents)." },
              { q: "Is shipping free?", a: "Yes — free shipping on domestic US orders." },
            ] : isApparel && !apparelItem?.comingSoon ? [
              { q: "What sizes are available?", a: apparelItem?.slug === "voronyz-oversized-tee"
                ? "The Heavyweight Tee ships in XS, S, M, L, XL, and XXL — same $45 price for every size."
                : apparelItem?.slug === "voronyz-core-hoodie"
                  ? "XS–XXL — same $75 price for every size."
                : "This piece runs XS–XXL." },
              { q: "What colors are available?", a: apparelItem?.slug === "voronyz-oversized-tee"
                ? "Black, white, and grey are in stock. Pick a color to see the matching front and back shots."
                : apparelItem?.slug === "voronyz-core-hoodie"
                  ? "Black, grey, and white — same $75 price for every color. The gallery updates to the selected color, with the back of the same hoodie on the second photo."
                  : apparelItem?.outOfStockColors?.includes("grey")
                  ? "Grey is currently out of stock. Choose another listed color."
                  : "Pick any listed color that is in stock." },
              ...(apparelItem?.slug === "voronyz-oversized-tee"
                ? [{ q: "How much does it cost?", a: "$45 — flat price for every size and color." }]
                : apparelItem?.slug === "voronyz-core-hoodie"
                ? [{ q: "How much does it cost?", a: "$75 — flat price for every size and color." }]
                : []),
              { q: "When will my order ship?", a: "Orders typically ship within a few business days. You'll get updates by email." },
              { q: "Where can I browse the lineup?", a: "Open Apparel to browse by type — Shirts, Sweaters, and more." },
              { q: "Is shipping free?", a: "Yes — free shipping on domestic US orders." },
            ] : isApparel ? [
              { q: "What sizes are available?", a: "Most pieces run XS–XXL." },
              { q: "What colors are available?", a: "Grey is currently out of stock on apparel. Other listed colors can be pre-ordered." },
              { q: "Can I pre-order coming soon pieces?", a: "Yes. Choose your color and size, then pay now to join the waitlist. We ship your order when that product arrives — timing can be a day or much longer depending on the drop." },
              { q: "When will my pre-order ship?", a: "As soon as we receive the product. You'll get updates by email. Pre-orders are paid reservations, not instant ship." },
              { q: "Where can I browse the lineup?", a: "Open Apparel to browse by type — Shirts, Sweaters, and more. Engineering is separate." },
              { q: "Is shipping free?", a: "Yes — free shipping on domestic US orders once your pre-order ships." },
            ] : isGators ? [
              { q: "What is The Gators?", a: "A comfort clog named for the alligator 🐊 — closed toe, open back, thick cushioned platform, and easy-on wear for all-day comfort." },
              { q: "What colors are available?", a: "Black, White, and Alien Green. Grab your size while pairs last." },
              { q: "How much do they cost?", a: "$85 per pair." },
              { q: "Are they true to size?", a: "Yes — use Men's, Women's, or Kids' sizing and pick your usual US size for a comfortable clog fit." },
              { q: "How long does production take?", a: "Printed to order in about 1–2 days, then ships the next business day." },
              { q: "Is shipping free?", a: "Yes — free shipping on domestic US orders." },
            ] : isApocalypseBoots ? [
              { q: "What are Apocalypse Boots?", a: "Voronyz Apocalypse Boots are scale-textured 3D-printed boots built for comfort, durability, fit, and bold everyday style — a supportive boot silhouette with lasting TPU structure." },
              { q: "What colors are available?", a: "Black, White, and Alien Green." },
              { q: "Are they true to size?", a: "Yes — use Men's, Women's, or Kids' sizing and pick your usual US size for a secure boot fit." },
              { q: "How long does production take?", a: "Printed to order in about 1–2 days, then ships the next business day." },
              { q: "Is shipping free?", a: "Yes — free shipping on domestic US orders." },
            ] : isAlienRunners ? [
              { q: "What are Alien Runners?", a: "Voronyz Alien Runners are clog-inspired 3D-printed runners with a smooth side profile — dialed for comfort, durability, fit, and easy all-day style." },
              { q: "What colors are available?", a: "Black, White, and Alien Green." },
              { q: "Are they true to size?", a: "Yes — use Men's, Women's, or Kids' sizing and pick your usual US size for a comfortable clog-runner fit." },
              { q: "How long does production take?", a: "Printed to order in about 1–2 days, then ships the next business day." },
              { q: "Is shipping free?", a: "Yes — free shipping on domestic US orders." },
            ] : isTRexes ? [
              { q: "What are T-Rexes?", a: "Voronyz T-Rexes are 3D-printed TPU clogs/mules with a sculpted silhouette and durable lattice underfoot — engineered for easy-on everyday wear." },
              { q: "What colors will be available?", a: "Black, White, and Alien Green." },
              { q: "When can I buy them?", a: "T-Rexes are coming soon. Color previews are live now — checkout opens when the drop is ready." },
              { q: "Are they true to size?", a: "Sizing details land with the drop. Use Men's, Women's, or Kids' sizing once T-Rexes are for sale." },
              { q: "Is shipping free?", a: "Yes — free shipping on domestic US orders when T-Rexes ship." },
            ] : isLoafers ? [
              { q: "What are Voronyz Loafers?", a: "Voronyz Loafers — Bringing Comfort to the Office. A professional 3D-printed TPU dress loafer with Voronyz fit and durability, a semi-wide toe box, and cushioned comfort infill. Slip-on. No laces." },
              { q: "What colors are available?", a: "Black, White, and Alien Green." },
              { q: "Are they true to size?", a: "Yes — use Men's, Women's, or Kids' sizing and pick your usual US size for a snug, healthy semi-wide fit." },
              { q: "How long does production take?", a: "Printed to order in about 1–2 days, then ships the next business day." },
              { q: "Is shipping free?", a: "Yes — free shipping on domestic US orders." },
            ] : [
              { q: "What are Recovery Air Slides?", a: "Voronyz Recovery Air Slides are 3D-printed slides with a foamed TPU lattice from sole to strap — lightweight footwear made for comfort, durability, and everyday wear at voronyz.com." },
              { q: "What colors are available?", a: "Black, White, and Alien Green." },
              { q: "Fit & Comfort", a: V3_SLIDES_FIT_COMFORT },
              { q: "What if my size doesn't fit?", a: "They're going to fit and also be extremely comfortable. Trust the process." },
              { q: "Are they waterproof?", a: "Yes. 100% waterproof. Throw them in your washer to clean!" },
              { q: "How long does production take?", a: "Each pair is 3D-printed to order in about a day, then ships the next business day." },
            ]}
          />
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
      titleName: "Dragonflies",
      description:
        "Lightweight 3D-printed sneakers with custom lattice sole and interchangeable laces. $95.",
      images: ["/images/showroom/dragonflies/black/side_lateral.webp"],
      slug,
    });
  }

  if (slug === "slip-ons") {
    return pdpMetadata({
      titleName: SPORT_CLOGS_NAME,
      description: `Sport Clogs — minimal 3D-printed footwear with a flexible lattice sole. $${SLIP_ONS_PRICE_CENTS / 100}.`,
      images: ["/images/showroom/slip-ons/black/hero-v659.webp"],
      slug,
    });
  }

  if (slug === "apocalypse-boots") {
    return pdpMetadata({
      titleName: "Apocalypse Boots",
      description: APOCALYPSE_BOOTS_META_DESCRIPTION,
      images: [...APOCALYPSE_BOOTS_SHOWROOM_IMAGES],
      slug,
    });
  }

  if (slug === "alien-runners") {
    return pdpMetadata({
      titleName: "Alien Runners",
      description: ALIEN_RUNNERS_DESCRIPTION,
      images: [...ALIEN_RUNNERS_SHOWROOM_IMAGES],
      slug,
    });
  }

  if (slug === T_REXES_SLUG) {
    return pdpMetadata({
      titleName: T_REXES_NAME,
      description: T_REXES_DESCRIPTION,
      images: [...T_REXES_SHOWROOM_IMAGES],
      slug,
    });
  }

  if (slug === LOAFERS_SLUG) {
    return pdpMetadata({
      titleName: LOAFERS_NAME,
      description: LOAFERS_META_DESCRIPTION,
      images: [...LOAFERS_SHOWROOM_IMAGES],
      slug,
    });
  }

  if (slug === "v3-slides") {
    return pdpMetadata({
      titleName: "Recovery Air Slides — 3D-Printed Lattice Slides",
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
      titleName: GATORS_NAME,
      description: GATORS_DESCRIPTION,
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
      titleName: "Blueprints — Raw 3D Footwear Geometry $10",
      description:
        "Voronyz Blueprints are raw 3D geometry files only — Recovery Air Slides, Sport Clogs, Dragonflies, Apocalypse Boots, Alien Runners. $10 each. Finished footwear is engineered with proprietary multi-density slicer profiles and foaming AIR TPU.",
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
    titleName: RECOVERY_AIR_SLIDES_NAME,
    description: V3_SLIDES_META_DESCRIPTION,
    images: [...V3_SLIDES_IMAGES],
    slug: "v3-slides",
  });
}


