"use client";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { filterAccessoryProducts, filterFootwearProducts, filterHealthProducts } from "@/lib/productCategories";
import { getFootwearCatalogSeed, type FootwearListProduct } from "@/lib/footwear";
import { useEffect, useMemo, useState, useCallback, type ReactNode } from "react";
import { getHealthCatalogSeed, TRAIL_MIX_SLUG } from "@/lib/trailMix";
import SoftImage from "@/components/ui/SoftImage";
import LogoLoader from "@/components/ui/LogoLoader";
import { formatCentsAsCurrency } from "@/lib/money";
import {
  FILAMENT_SLUG,
  FILAMENT_THUMBNAIL_URL,
  filamentSoldOut,
  getAccessoryCatalogSeed,
} from "@/lib/filament";
import {
  STL_FILES_ALT_IMAGE_URL,
  STL_FILES_SLUG,
  STL_FILES_THUMBNAIL_URL,
} from "@/lib/stlFiles";
import {
  APPAREL_CATALOG,
  apparelCoverObjectPositionClass,
} from "@/lib/apparel";
import ApparelProductGrid, {
  type ApparelGridProduct,
} from "@/components/apparel/ApparelProductGrid";
import HomeSecondaryLinks from "@/components/HomeSecondaryLinks";
import HomeStlListing from "@/components/HomeStlListing";
import FootwearBrowse from "@/components/footwear/FootwearBrowse";
import FootwearShelfWall from "@/components/footwear/FootwearShelfWall";
import HomeFootwearHighlights from "@/components/footwear/HomeFootwearHighlights";
import AllFootwearStudioRender from "@/components/footwear/AllFootwearStudioRender";
import { GATORS_SLUG, GATORS_THUMBNAIL_URL } from "@/lib/gators";
import {
  CELTIC_MIST_HERO_EYEBROW,
  CELTIC_MIST_HERO_LINE,
  CELTIC_MIST_LIFESTYLE_SHOES,
  CELTIC_MIST_LIFESTYLE_SHOES_WIDE,
  CELTIC_MIST_PARTNER_LEDE,
  CELTIC_MIST_PARTNER_SUPPORT,
  CELTIC_MIST_SLUGS,
  isCelticMistSlug,
} from "@/lib/celticMist";

/** Homepage apparel teaser — a couple of highlights, not the full catalog. */
const HOME_APPAREL_TEASER_SLUGS = [
  "voronyz-oversized-tee",
  "voronyz-core-hoodie",
] as const;

/** Homepage Celtic Mist teaser — footwear-first partner sprays (Collaborative /health). */
const HOME_CELTIC_MIST_TEASER_SLUGS = [...CELTIC_MIST_SLUGS] as const;

/** Keep framed product art fully visible — mist bottle + STL wireframe (no crop-zoom). */
function productCardImageFitClass(slug: string, src: string): string {
  const key = (slug || "").trim().toLowerCase();
  if (isCelticMistSlug(key) || key === STL_FILES_SLUG) {
    return "object-contain object-center";
  }
  return `object-cover ${apparelCoverObjectPositionClass(src)}`;
}

/** Shop-all CTA under the home Footwear and Apparel teasers — shared width so both match. */
const SHOP_ALL_CTA_CLASS =
  "inline-flex h-11 w-60 items-center justify-center whitespace-nowrap rounded-md bg-neutral-900 px-7 text-sm font-bold text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1)] transition-colors hover:bg-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:ring-offset-2";

type Product = FootwearListProduct;

/* Alt hover images only — no marketing / category pills on thumbnails (name already says what it is). */
const productMeta: Record<string, {
  promo?: string;
  altImage?: string;
}> = {
  "v3-slides": {
    altImage: "/images/showroom/slides/black/front.webp",
    // Cover always comes from pure side.webp via V3_SLIDES_HERO_IMAGE / showroom.
  },
  dragonfly: {
    altImage: "/images/showroom/dragonflies/black/front_34.webp",
  },
  "slip-ons": {
    altImage: "/images/showroom/slip-ons/black/angle-01.webp",
  },
  "apocalypse-boots": {
    altImage: "/images/showroom/apocalypse-boots/black/front_34.webp",
  },
  "tpu-90a-filament": {},
  [STL_FILES_SLUG]: {
    altImage: STL_FILES_ALT_IMAGE_URL,
  },
};

function cardMetaForSlug(slug: string) {
  const s = (slug || "").trim().toLowerCase();
  switch (s) {
    case "v3-slides":
      return productMeta["v3-slides"];
    case "dragonfly":
      return productMeta.dragonfly;
    case "slip-ons":
      return productMeta["slip-ons"];
    case "apocalypse-boots":
      return productMeta["apocalypse-boots"];
    case FILAMENT_SLUG:
    case "tpu-90a-filament":
      return productMeta["tpu-90a-filament"];
    default:
      return productMeta[s] as (typeof productMeta)["v3-slides"] | undefined;
  }
}

type ProductsContentProps = {
  /** Default "footwear" keeps Engineering/Collaborative products out of the All Footwear grid. */
  category?: "footwear" | "accessories" | "health" | "all";
  /** When true (home page), show a bounce arrow under the bold heading as a scroll cue. */
  showScrollCue?: boolean;
  /** Skip the hex wrapper — homepage uses solid black; shop pages keep the honeycomb. */
  embedded?: boolean;
  /**
   * Homepage Recovery Air Slides clip — after About links and the blocks under them.
   */
  afterAboutBlock?: ReactNode;
  /**
   * Homepage already renders Advanced Footwear at the very top — skip the
   * duplicate grid near the bottom.
   */
  omitAdvancedFootwear?: boolean;
  /**
   * Homepage editorial hero already says "Step Into the Future" — skip the
   * duplicate spotlight heading.
   */
  omitStepIntoHeading?: boolean;
  /**
   * Homepage Footwear Showroom is the one footwear universe — skip the
   * duplicate per-shoe spotlight grid in ProductsContent.
   */
  omitHomeFootwearHighlights?: boolean;
  /**
   * Homepage Apparel Rack already features apparel — skip the duplicate
   * apparel teaser cards lower on the page.
   */
  omitHomeApparelTeaser?: boolean;
};

function categorySeed(category: ProductsContentProps["category"]): Product[] {
  if (category === "footwear") return getFootwearCatalogSeed();
  if (category === "accessories") return getAccessoryCatalogSeed();
  if (category === "health") return getHealthCatalogSeed();
  return [];
}

export default function ProductsContent({
  category = "footwear",
  showScrollCue = false,
  embedded = false,
  afterAboutBlock = null,
  omitAdvancedFootwear = false,
  omitStepIntoHeading = false,
  omitHomeFootwearHighlights = false,
  omitHomeApparelTeaser = false,
}: ProductsContentProps) {
  const searchParams = useSearchParams();
  const searchQuery = searchParams.get("q");
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>(() =>
    !searchQuery ? categorySeed(category) : [],
  );
  const [loading, setLoading] = useState(true);
  const [navigatingSlug, setNavigatingSlug] = useState<string | null>(null);

  const handleCardClick = useCallback(
    (e: React.MouseEvent, slug: string) => {
      e.preventDefault();
      setNavigatingSlug(slug);
      router.push(`/products/${slug}`);
    },
    [router],
  );

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();

    async function fetchProducts() {
      // Seed footwear / Engineering / Collaborative immediately so the grid never goes empty behind the logo loader.
      if (!searchQuery) {
        const seed = categorySeed(category);
        if (seed.length > 0) setProducts(seed);
      }
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (searchQuery) params.set("q", searchQuery);
        // Server filters by category so All Footwear skips heavy catalog sync.
        if (category !== "all") params.set("category", category);
        const qs = params.toString();
        const url = qs ? `/api/search?${qs}` : "/api/search";
        const response = await fetch(url, { signal: controller.signal });
        if (response.ok) {
          const data = await response.json();
          let list: Product[] = data.products || [];
          // Client-side filter remains as a safety net for cached/old responses.
          if (category === "footwear") list = filterFootwearProducts(list);
          else if (category === "accessories") list = filterAccessoryProducts(list);
          else if (category === "health") list = filterHealthProducts(list);
          if (!cancelled) {
            // Keep static seed if the API returned nothing (DB outage / schema lag).
            if (list.length > 0) {
              setProducts(list);
            } else {
              const seed = !searchQuery ? categorySeed(category) : [];
              setProducts(seed);
            }
          }
        } else if (!cancelled) {
          const seed = !searchQuery ? categorySeed(category) : [];
          setProducts(seed);
        }
      } catch (error) {
        if ((error as Error)?.name === "AbortError") return;
        console.error("Failed to fetch products:", error);
        if (!cancelled) {
          const seed = !searchQuery ? categorySeed(category) : [];
          setProducts(seed);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    fetchProducts();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [searchQuery, category]);

  const isHomeFootwearTeaser =
    showScrollCue && category === "footwear" && !searchQuery;
  const showApparelContinuation = category === "footwear" && !searchQuery;
  /** Shopping catalog on All Footwear; home uses per-shoe spotlights, with All Footwear at the bottom. */
  const useFootwearBrowse =
    category === "footwear" && !searchQuery && !isHomeFootwearTeaser;

  const displayProducts = products;

  const heading =
    searchQuery
      ? `Results for "${searchQuery}"`
      : category === "accessories"
      ? "Engineering"
      : category === "health"
      ? "Collaborative"
      : "Step into the future";
  /** Footwear stays heading-only (like Apparel on home) — no supporting paragraph. */
  const subheading =
    category === "accessories"
      ? "TPU 90A, foaming TPU Air, and PLA, plus printable shoe STLs."
      : category === "health"
      ? "Helping the small businesses we support and stand for grow and be seen on the Voronyz marketplace."
      : null;
  const emptyHref =
    category === "accessories"
      ? "/accessories"
      : category === "health"
        ? "/health"
        : "/products";
  const emptyLabel =
    category === "accessories"
      ? "View Engineering"
      : category === "health"
        ? "View Collaborative"
        : "View all products";

  const apparelTeaserProducts = useMemo((): ApparelGridProduct[] => {
    if (!showApparelContinuation) return [];
    const bySlug = new Map(APPAREL_CATALOG.map((item) => [item.slug, item]));
    return HOME_APPAREL_TEASER_SLUGS.flatMap((slug) => {
      const item = bySlug.get(slug);
      if (!item) return [];
      return [
        {
          id: `catalog-${item.slug}`,
          slug: item.slug,
          name: item.name,
          description: item.description,
          priceCents: item.priceCents,
          currency: "usd",
          cover: item.image,
          colors: item.colors,
          sizes: item.sizes,
          subcategory: item.subcategory,
        },
      ];
    });
  }, [showApparelContinuation]);

  const isEngineeringCatalog = category === "accessories" && !searchQuery;
  const homeSectionTitleClass =
    "text-2xl sm:text-[1.75rem] font-bold tracking-tight text-neutral-900 text-center";
  const sectionHeadingClass = isEngineeringCatalog
    ? "text-3xl font-bold tracking-tight text-[#111111] text-center"
    : "text-3xl font-bold tracking-tight text-neutral-900 text-center";
  const titleClass = isHomeFootwearTeaser ? homeSectionTitleClass : sectionHeadingClass;
  const TitleTag = isHomeFootwearTeaser ? "h2" : "h1";
  /** Homepage heading stays plain type; click still opens All Footwear (/products). */
  const headingHref = isHomeFootwearTeaser ? "/products" : undefined;
  const headingNode = headingHref ? (
    <Link
      href={headingHref}
      className="rounded-sm text-inherit no-underline transition-colors hover:text-neutral-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:ring-offset-2"
    >
      {heading}
    </Link>
  ) : (
    heading
  );
  const shellClass = embedded
    ? "min-h-0"
    : useFootwearBrowse || isEngineeringCatalog
      ? "studio-white-page min-h-[80vh] bg-[#FFFFFF]"
      : "min-h-[80vh] bg-[#F6F5F1]";
  const engineeringCardRadius = isEngineeringCatalog
    ? "rounded-[2px]"
    : "rounded-2xl";

  /* ── Logo loader only when we have nothing to show yet ── */
  if (loading && products.length === 0) {
    return (
      <div className={shellClass}>
        <div className="container py-16">
          <div className="mb-12 text-center">
            <TitleTag className={titleClass}>
              {headingNode}
            </TitleTag>
            {!searchQuery && subheading && (
              <p className="mt-2 text-sm text-neutral-500 max-w-md mx-auto">
                {subheading}
              </p>
            )}
            {!showScrollCue && subheading && <div className="mt-6 h-px bg-neutral-200" />}
          </div>
          <div className="flex min-h-[40vh] items-center justify-center py-16">
            <LogoLoader size="lg" label="Loading" />
          </div>
        </div>
      </div>
    );
  }

  /* ── helper: resolve cover + alt images ── */
  function getImages(p: Product) {
    const slugKey = (p.slug || "").trim().toLowerCase();
    const meta = cardMetaForSlug(slugKey);
    const images = (p.images as string[] | null) ?? [];
    const isV3 = slugKey === "v3-slides";

    const celticMistThumb = isCelticMistSlug(slugKey)
      ? (getHealthCatalogSeed().find((item) => item.slug === slugKey)?.thumbnail ?? images[0])
      : undefined;
    const cover = slugKey === GATORS_SLUG
      ? GATORS_THUMBNAIL_URL
      : slugKey === FILAMENT_SLUG
      ? FILAMENT_THUMBNAIL_URL
      : slugKey === STL_FILES_SLUG
      ? STL_FILES_THUMBNAIL_URL
      : celticMistThumb
      ? celticMistThumb
      : isV3
      ? "/images/showroom/slides/black/side.webp"
      : (p.thumbnail || images[0]);

    const alt = meta?.altImage ?? (images[1] ? (
      isV3 ? "/images/showroom/slides/black/front.webp" : images[1]
    ) : undefined);

    return { cover, alt };
  }

  const catalogHeading = isHomeFootwearTeaser ? null : (
    <div className="mb-12 text-center">
      <TitleTag className={titleClass}>
        {headingNode}
      </TitleTag>
      {!searchQuery && subheading && (
        <p className="mt-2 text-sm text-neutral-500 max-w-md mx-auto">
          {subheading}
        </p>
      )}
      {!showScrollCue && subheading && <div className="mt-6 h-px bg-neutral-200" />}
    </div>
  );

  // All Footwear is footwear-only — never append Apparel under the silhouette grid.
  const apparelSection =
    !useFootwearBrowse &&
    showApparelContinuation &&
    !omitHomeApparelTeaser &&
    apparelTeaserProducts.length > 0 ? (
      <section
        id="apparel"
        aria-labelledby="footwear-apparel-heading"
        className="container py-16 sm:py-24"
      >
        <div className="mb-8 sm:mb-10 text-center">
          <h2
            id="footwear-apparel-heading"
            className={homeSectionTitleClass}
          >
            Apparel
          </h2>
        </div>

        <ApparelProductGrid products={apparelTeaserProducts} />

        <div className="mt-10 sm:mt-12 flex justify-center">
          <Link
            href="/apparel"
            className={SHOP_ALL_CTA_CLASS}
          >
            Shop all apparel
          </Link>
        </div>
      </section>
      ) : null;

  // All Footwear: Nike silhouettes + exploded toolhead still (no video / apparel).
  const studioRender = useFootwearBrowse ? <AllFootwearStudioRender /> : null;

  return (
    <div className={shellClass}>
      {useFootwearBrowse ? (
        <>
          <FootwearShelfWall />
          {studioRender}
        </>
      ) : (
      <div className={`container ${isHomeFootwearTeaser ? "py-0" : "py-16"}`}>
        {catalogHeading}

        {/* ── Empty state ── */}
        {displayProducts.length === 0 && searchQuery ? (
          <div className="text-center py-20">
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-neutral-100">
              <svg className="h-7 w-7 text-neutral-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
              </svg>
            </div>
            <p className="text-neutral-600 mb-2 text-lg font-medium">No results found</p>
            <p className="text-neutral-400 text-sm mb-6">
              We couldn&apos;t find anything matching &quot;{searchQuery}&quot;
            </p>
            <Link
              href={emptyHref}
              className="inline-flex items-center gap-2 rounded-full bg-black text-white px-6 py-2.5 text-sm font-medium hover:bg-neutral-800 transition-colors"
            >
              {emptyLabel}
            </Link>
          </div>
        ) : isHomeFootwearTeaser && !omitHomeFootwearHighlights ? (
          /* ── Optional homepage spotlights (skipped when Showroom is the footwear universe) ── */
          <HomeFootwearHighlights hideHeading={omitStepIntoHeading} />
        ) : isHomeFootwearTeaser ? null : (
          /* ── Product grid (Engineering / Collaborative / search) ── */
          <>
          {isEngineeringCatalog ? (
            <div className="mx-auto mb-8 max-w-3xl overflow-hidden rounded-[2px] bg-[#FFFFFF] ring-1 ring-black/10 sm:mb-10">
              <div className="relative aspect-[4/3] w-full bg-[#FFFFFF]">
                <SoftImage
                  src="/images/extruder-real.jpg"
                  alt="Voronyz in-house stainless-steel TPU pellet-to-filament extruder in the workshop"
                  fill
                  className="object-contain object-center"
                  sizes="(max-width: 768px) 100vw, 48rem"
                />
              </div>
            </div>
          ) : null}
          <div className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 xl:grid-cols-4">
            {displayProducts.map((p) => {
              const slugKey = (p.slug || "").trim().toLowerCase();
              const { cover, alt } = getImages(p);
              const meta = cardMetaForSlug(slugKey);
              const isNavigating = navigatingSlug === p.slug;
              const priceLabel =
                typeof p.priceCents === "number" && p.priceCents > 0
                  ? formatCentsAsCurrency(p.priceCents)
                  : null;

              return (
                <Link
                  key={p.id}
                  href={`/products/${p.slug}`}
                  onClick={(e) => handleCardClick(e, p.slug)}
                  className={`group block outline-none cursor-pointer transition-all duration-200 active:scale-[0.98] ${
                    isNavigating ? "pointer-events-none" : ""
                  }`}
                >
                  <div
                    className={`relative aspect-square w-full overflow-hidden ${engineeringCardRadius} bg-[#FFFFFF] ring-1 ring-black/10 transition-all duration-300 group-hover:shadow-xl group-hover:ring-black/15 ${
                      isNavigating ? "ring-black/15 shadow-xl" : ""
                    }`}
                  >
                    <div className="absolute inset-0">
                      <SoftImage
                        key={cover}
                        src={cover}
                        alt={p.name}
                        fill
                        className={`${productCardImageFitClass(slugKey, cover)} transition-all duration-500 ${
                          alt ? "group-hover:opacity-0" : "group-hover:scale-105"
                        } ${isNavigating ? "scale-105 brightness-90" : ""}`}
                        sizes="(max-width: 640px) 50vw, (max-width: 768px) 50vw, (max-width: 1280px) 33vw, 25vw"
                      />
                      {alt && (
                        <SoftImage
                          key={alt}
                          src={alt}
                          alt={`${p.name} – alternate view`}
                          fill
                          showLogoPlaceholder={false}
                          className={`${productCardImageFitClass(slugKey, alt)} opacity-0 transition-all duration-500 group-hover:opacity-100 group-hover:scale-105`}
                          sizes="(max-width: 640px) 50vw, (max-width: 768px) 50vw, (max-width: 1280px) 33vw, 25vw"
                          loading="lazy"
                        />
                      )}
                    </div>
                    {(slugKey === TRAIL_MIX_SLUG ||
                      (slugKey === FILAMENT_SLUG && filamentSoldOut())) && (
                      <div className="absolute top-3 left-3 z-10">
                        <span className="rounded-[2px] px-3 py-1 text-[11px] font-semibold uppercase tracking-wider shadow-sm bg-neutral-900 text-white">
                          Sold Out
                        </span>
                      </div>
                    )}
                    {meta?.promo && (
                      <div className="absolute bottom-0 inset-x-0 z-10">
                        <div className="bg-gradient-to-t from-black/70 via-black/40 to-transparent px-4 pb-3.5 pt-8">
                          <span className="text-[12px] font-semibold text-white tracking-wide">
                            {meta.promo}
                          </span>
                        </div>
                      </div>
                    )}
                    {isNavigating && (
                      <div className={`absolute inset-0 flex items-center justify-center bg-black/20 backdrop-blur-[2px] ${engineeringCardRadius} animate-in fade-in duration-200 z-20`}>
                        <LogoLoader size="sm" tone="light" showBar={false} className="!gap-0" />
                      </div>
                    )}
                  </div>
                  <div className="mt-4 px-0.5">
                    <h2 className="text-[15px] font-semibold text-[#111111] group-hover:text-black transition-colors line-clamp-2">
                      {p.name}
                    </h2>
                    {priceLabel ? (
                      <p className="mt-1 text-sm font-medium tabular-nums text-[#111111]">
                        {priceLabel}
                      </p>
                    ) : null}
                  </div>
                </Link>
              );
            })}
          </div>
          </>
        )}

        {isHomeFootwearTeaser ? (
          <section
            id="stl-files"
            aria-labelledby="home-stl-heading"
            className="home-lab-section"
          >
            <div className="tech-grid tech-grid--arch" aria-hidden />
            <div className="home-lab-section__inner">
              <h2 id="home-stl-heading" className="sr-only">
                Digital Files
              </h2>
              <HomeStlListing />
            </div>
          </section>
        ) : null}

        {isHomeFootwearTeaser ? (
          <section
            id="celtic-mist"
            aria-labelledby="home-celtic-mist-heading"
            className="home-lab-section celtic-mist-section"
            data-celtic-mist-studio=""
          >
            <div className="tech-grid tech-grid--arch" aria-hidden />
            {/* Legacy hash target so /#aine-fern still lands on this partner block. */}
            <span id="aine-fern" className="sr-only" aria-hidden="true" />
            <div className="home-lab-section__inner">
            <div className="mb-8 sm:mb-10 text-center max-w-3xl mx-auto">
              <h2
                id="home-celtic-mist-heading"
                className="text-2xl sm:text-[1.75rem] font-semibold tracking-tight text-[#121214] text-center"
              >
                Celtic Mist
              </h2>
              <p className="mt-3 text-sm sm:text-[15px] leading-relaxed text-neutral-600">
                {CELTIC_MIST_PARTNER_LEDE}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-neutral-500">
                {CELTIC_MIST_PARTNER_SUPPORT}
              </p>
            </div>
            {/* Celtic Mist spray lead + individual scent cards only — full-color studio. */}
            <div className="mx-auto w-full max-w-5xl space-y-3 sm:space-y-6">
              <Link
                href={`/products/${HOME_CELTIC_MIST_TEASER_SLUGS[0]}`}
                onClick={(e) => handleCardClick(e, HOME_CELTIC_MIST_TEASER_SLUGS[0])}
                className="celtic-mist-hero group relative block w-full overflow-hidden rounded-[2px] bg-white ring-1 ring-black/10 transition-all duration-300 hover:shadow-xl hover:ring-black/15 aspect-[16/9] sm:aspect-[21/9]"
              >
                {/* Opaque white studio plate — architectural grid never sits behind the photo. */}
                <span className="celtic-mist-photo-plate absolute inset-0 bg-white" aria-hidden />
                {/* Mobile 16:9 — Celtic Mist spray hero. */}
                <SoftImage
                  src={CELTIC_MIST_LIFESTYLE_SHOES}
                  alt="Celtic Mist freshening spray — keep every Voronyz pair fresh"
                  fill
                  className="celtic-mist-photo object-cover object-center transition-transform duration-500 group-hover:scale-[1.03] sm:hidden"
                  sizes="100vw"
                />
                {/* Desktop 21:9 — same spray hero, wide crop. */}
                <SoftImage
                  src={CELTIC_MIST_LIFESTYLE_SHOES_WIDE}
                  alt="Celtic Mist freshening spray — keep every Voronyz pair fresh"
                  fill
                  className="celtic-mist-photo hidden object-cover object-center transition-transform duration-500 group-hover:scale-[1.03] sm:block"
                  sizes="64rem"
                />
                {/* Crisp dark type plate — no grey/black wash over the product photo. */}
                <div className="absolute bottom-0 left-0 right-0 p-5 sm:p-8">
                  <div className="inline-block max-w-full rounded-[2px] bg-white/92 px-3 py-2 ring-1 ring-black/10 sm:px-4 sm:py-2.5">
                    <p className="text-xs font-medium uppercase tracking-[0.18em] text-neutral-600">
                      {CELTIC_MIST_HERO_EYEBROW}
                    </p>
                    <p className="mt-1 text-lg sm:text-2xl font-semibold tracking-tight text-[#121214]">
                      {CELTIC_MIST_HERO_LINE}
                    </p>
                    <span className="mt-3 inline-flex h-9 items-center justify-center rounded-[2px] bg-[#0b0b0d] px-4 text-[11px] font-bold uppercase tracking-[0.14em] text-white sm:mt-4 sm:h-10 sm:px-5 sm:text-xs">
                      Explore Celtic Mist
                    </span>
                  </div>
                </div>
              </Link>
              <div className="grid grid-cols-3 gap-2.5 sm:gap-5">
                {HOME_CELTIC_MIST_TEASER_SLUGS.flatMap((slug) => {
                  const p = getHealthCatalogSeed().find(
                    (item) => (item.slug || "").trim().toLowerCase() === slug,
                  );
                  return p ? [p] : [];
                }).map((p) => {
                  const slugKey = (p.slug || "").trim().toLowerCase();
                  // Full-color bottle only — never hover-swap to black studio lifestyle shots.
                  const { cover } = getImages(p);
                  const isNavigating = navigatingSlug === p.slug;
                  // Compact teaser label: scent name only (full title lives on the PDP).
                  const scentLabel = p.name.replace(/\s+Freshening Spray$/i, "");
                  return (
                    <Link
                      key={p.id}
                      href={`/products/${p.slug}`}
                      onClick={(e) => handleCardClick(e, p.slug)}
                      className={`celtic-mist-card group block w-full min-w-0 outline-none cursor-pointer transition-all duration-200 active:scale-[0.98] ${
                        isNavigating ? "pointer-events-none" : ""
                      }`}
                    >
                      <div
                        className={`relative aspect-square w-full overflow-hidden rounded-[2px] bg-white ring-1 ring-black/5 transition-all duration-300 group-hover:shadow-xl group-hover:ring-black/10 ${
                          isNavigating ? "ring-black/10 shadow-xl" : ""
                        }`}
                      >
                        <span className="celtic-mist-photo-plate absolute inset-0 bg-white" aria-hidden />
                        <div className="absolute inset-0">
                          <SoftImage
                            key={cover}
                            src={cover}
                            alt={p.name}
                            fill
                            className={`celtic-mist-photo ${productCardImageFitClass(slugKey, cover)} transition-all duration-500 group-hover:scale-105`}
                            sizes="(max-width: 640px) 33vw, 20rem"
                          />
                        </div>
                        {isNavigating && (
                          <div className="absolute inset-0 z-20 flex items-center justify-center rounded-[2px] bg-white/50">
                            <LogoLoader size="sm" tone="dark" showBar={false} className="!gap-0" />
                          </div>
                        )}
                      </div>
                      <div className="mt-2 px-0.5 text-center sm:mt-4">
                        <h3 className="text-[11px] leading-snug font-semibold text-neutral-900 transition-colors group-hover:text-black line-clamp-2 sm:text-[15px] sm:leading-normal">
                          {scentLabel}
                        </h3>
                        <p className="mt-0.5 text-[11px] text-neutral-500 sm:mt-1 sm:text-sm">
                          From $9.50
                        </p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
            </div>
          </section>
        ) : null}

        {isHomeFootwearTeaser ? (
          <section
            id="engineering"
            aria-labelledby="home-engineering-heading"
            className="home-lab-section"
          >
            <div className="tech-grid tech-grid--arch" aria-hidden />
            <div className="home-lab-section__inner">
              <div className="mb-8 sm:mb-10 text-center">
                <h2
                  id="home-engineering-heading"
                  className="text-center text-4xl font-bold tracking-tight text-[#111111] sm:text-5xl md:text-6xl"
                >
                  Engineering
                </h2>
                <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-[#374151] sm:text-[15px]">
                  We manufacture our own TPU AIR in-house — then print footwear on demand.
                  No mystery third-party foam. Material science, end to end.
                </p>
              </div>
              <div className="mx-auto mb-8 max-w-3xl overflow-hidden rounded-2xl bg-[#FFFFFF] ring-1 ring-black/5 sm:mb-10 sm:rounded-3xl">
                <div className="relative aspect-[4/3] w-full bg-[#FFFFFF]">
                  <SoftImage
                    src="/images/extruder-real.jpg"
                    alt="Voronyz in-house stainless-steel TPU pellet-to-filament extruder in the workshop"
                    fill
                    className="object-contain object-center"
                    sizes="(max-width: 768px) 100vw, 48rem"
                  />
                </div>
              </div>
              {/* Filament first — STLs only appear here as the image-led listing below. */}
              <div className="mx-auto grid max-w-md grid-cols-1 gap-4 sm:gap-6">
                {getAccessoryCatalogSeed()
                  .filter((p) => (p.slug || "").trim().toLowerCase() === FILAMENT_SLUG)
                  .map((p) => {
                    const slugKey = (p.slug || "").trim().toLowerCase();
                    const { cover, alt } = getImages(p);
                    const isNavigating = navigatingSlug === p.slug;
                    return (
                      <Link
                        key={p.id}
                        href={`/products/${p.slug}`}
                        onClick={(e) => handleCardClick(e, p.slug)}
                        className={`group block outline-none cursor-pointer transition-all duration-200 active:scale-[0.98] ${
                          isNavigating ? "pointer-events-none" : ""
                        }`}
                      >
                        <div
                          className={`relative aspect-square w-full overflow-hidden rounded-2xl bg-white ring-1 ring-black/5 shadow-[0_10px_28px_rgba(18,18,20,0.05)] transition-all duration-300 group-hover:shadow-xl group-hover:ring-black/10 ${
                            isNavigating ? "ring-black/10 shadow-xl" : ""
                          }`}
                        >
                          <SoftImage
                            key={cover}
                            src={cover}
                            alt={p.name}
                            fill
                            className={`${productCardImageFitClass(slugKey, cover)} transition-all duration-500 ${
                              alt ? "group-hover:opacity-0" : "group-hover:scale-105"
                            } ${isNavigating ? "scale-105 brightness-90" : ""}`}
                            sizes="(max-width: 768px) 80vw, 24rem"
                          />
                          {alt && (
                            <SoftImage
                              key={alt}
                              src={alt}
                              alt={`${p.name} – alternate view`}
                              fill
                              showLogoPlaceholder={false}
                              className={`${productCardImageFitClass(slugKey, alt)} opacity-0 transition-all duration-500 group-hover:opacity-100 group-hover:scale-105`}
                              sizes="(max-width: 768px) 80vw, 24rem"
                              loading="lazy"
                            />
                          )}
                          {filamentSoldOut() && (
                            <div className="absolute top-3 left-3 z-10">
                              <span className="rounded-[2px] px-3 py-1 text-[11px] font-semibold uppercase tracking-wider shadow-sm bg-neutral-900 text-white">
                                Sold Out
                              </span>
                            </div>
                          )}
                          {isNavigating && (
                            <div className="absolute inset-0 z-20 flex items-center justify-center rounded-2xl bg-black/20 backdrop-blur-[2px]">
                              <LogoLoader size="sm" tone="light" showBar={false} className="!gap-0" />
                            </div>
                          )}
                        </div>
                        <div className="mt-4 px-0.5">
                          <h3 className="text-[15px] font-bold text-[#111111] transition-colors group-hover:text-black line-clamp-2">
                            {p.name}
                          </h3>
                        </div>
                      </Link>
                    );
                  })}
              </div>

              <div className="mt-8 sm:mt-10 flex justify-center">
                <Link href="/accessories" className={SHOP_ALL_CTA_CLASS}>
                  Shop all engineering
                </Link>
              </div>
            </div>
          </section>
        ) : null}

        {/* Apparel Rack already covers apparel on the homepage — no duplicate teaser.
            All Footwear never shows apparel (gated inside apparelSection). */}
        {apparelSection}

        {isHomeFootwearTeaser && (
          <>
            <HomeSecondaryLinks className="mt-12 sm:mt-16" />
            {afterAboutBlock}
            {/* Footwear universe lives in the Showroom above — never repeat listings here. */}
            {!omitAdvancedFootwear ? (
              <div className="mt-16 space-y-8 sm:mt-24 sm:space-y-10 lg:mt-28">
                <FootwearBrowse
                  products={products}
                  getImages={getImages}
                  variant="home"
                  heading="Advanced Footwear"
                />
                <div className="flex justify-center px-4">
                  <Link href="/products" className={SHOP_ALL_CTA_CLASS}>
                    Shop footwear
                  </Link>
                </div>
              </div>
            ) : null}
          </>
        )}
      </div>
      )}
    </div>
  );
}
