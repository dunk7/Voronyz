import { getSiteOrigin } from "@/lib/discountLinks";

export const BRAND_NAME = "Voronyz";
export const BRAND_LEGAL_NAME = "Voronyz";
export const BRAND_TAGLINE = "3D-Printed Footwear";
export const BRAND_DESCRIPTION =
  "Voronyz designs 3D-printed footwear — one-piece lattice slides, slip-ons, and shoes engineered with foamed TPU. Shop at voronyz.com.";

/** High-intent terms for metadata (kept short; never stuffed into body copy). */
export const BRAND_KEYWORDS = [
  "Voronyz",
  "voronyz.com",
  "3D-printed footwear",
  "3D-printed slides",
  "3D printed slides",
  "3D-printed shoes",
  "3D printed shoes",
  "3D printed clogs",
  "3D printed boots",
  "TPU lattice footwear",
  "3D printed shoe STL",
  "one-piece lattice slides",
] as const;

export const BRAND_SAME_AS = [
  "https://instagram.com/voronyz",
  "https://www.tiktok.com/@voronyz",
  "https://x.com/voronyz",
] as const;

export const BRAND_LOGO_PATH = "/logo.png";
/** Matches `V3_SLIDES_HERO_IMAGE` — kept as a string to avoid a footwear↔seo cycle. */
export const DEFAULT_OG_IMAGE_PATH = "/products/v3-slides/studio-hero.jpg";

/** Absolute site origin (no trailing slash). Prefer NEXT_PUBLIC_SITE_URL in production. */
export function siteOrigin(): string {
  return getSiteOrigin();
}

/** Absolute URL for a site path or already-absolute URL. */
export function absoluteUrl(pathOrUrl: string): string {
  const value = (pathOrUrl || "").trim();
  if (!value) return siteOrigin();
  if (/^https?:\/\//i.test(value)) return value;
  const path = value.startsWith("/") ? value : `/${value}`;
  return `${siteOrigin()}${path}`;
}

/** Page titles that lead with the brand name. */
export function brandTitle(pageName: string): string {
  const name = pageName.trim();
  if (!name) return `${BRAND_NAME} — ${BRAND_TAGLINE}`;
  if (name.toLowerCase().startsWith("voronyz")) return name;
  return `${BRAND_NAME} — ${name}`;
}

/** Meta description that leads with Voronyz when the copy does not already. */
export function brandDescription(description: string): string {
  const text = description.trim();
  if (!text) return BRAND_DESCRIPTION;
  if (/^voronyz\b/i.test(text)) return text;
  return `${BRAND_NAME} ${text}`;
}

export type ProductOfferInput = {
  name: string;
  description: string;
  slug: string;
  images: string[];
  priceCents: number;
  currency?: string;
  sku?: string | null;
  inStock: boolean;
  brandName?: string;
};

/** High-intent Product extras by slug (JSON-LD / Merchant — not visible H1 copy). */
function footwearSeoExtras(slug: string): Record<string, unknown> {
  const latticeProperty = {
    "@type": "PropertyValue" as const,
    name: "Construction",
    value: "3D-printed TPU lattice",
  };
  switch (slug) {
    case "v3-slides":
      return {
        category: "3D printed slides",
        material: "Foamed TPU",
        additionalProperty: [
          {
            "@type": "PropertyValue",
            name: "Construction",
            value: "One-piece 3D-printed lattice",
          },
          {
            "@type": "PropertyValue",
            name: "Search intent",
            value: "3D printed slides, TPU lattice footwear",
          },
        ],
      };
    case "slip-ons":
      return {
        category: "3D printed shoes",
        material: "TPU",
        additionalProperty: [latticeProperty],
      };
    case "dragonfly":
      return {
        category: "3D printed shoes",
        material: "TPU",
        additionalProperty: [latticeProperty],
      };
    case "gators":
      return {
        category: "3D printed clogs",
        material: "TPU",
        additionalProperty: [latticeProperty],
      };
    case "super-high-tech-stl":
      return {
        category: "3D printed shoe STL",
        additionalProperty: [
          {
            "@type": "PropertyValue",
            name: "Format",
            value: "Printable footwear STL",
          },
          {
            "@type": "PropertyValue",
            name: "Models",
            value:
              "Recovery Air Slides, Slip-Ons, Dragonflies, Apocalypse Boots, Alien Runners",
          },
        ],
      };
    default:
      return {};
  }
}

/** Schema.org Product JSON-LD for a product detail page. */
export function productJsonLd(input: ProductOfferInput) {
  const currency = (input.currency || "USD").toUpperCase();
  const images = input.images
    .filter(Boolean)
    .map((src) => absoluteUrl(src));
  const url = absoluteUrl(`/products/${input.slug}`);
  const price = (Math.max(0, input.priceCents) / 100).toFixed(2);
  const brandName = input.brandName || BRAND_NAME;
  // JSON-LD / SEO name leads with Voronyz; visible PDP H1 stays clean.
  const schemaName = /^voronyz\b/i.test(input.name.trim())
    ? input.name.trim()
    : `${brandName} ${input.name.trim()}`;

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: schemaName,
    description: input.description,
    image: images.length > 0 ? images : [absoluteUrl(DEFAULT_OG_IMAGE_PATH)],
    sku: input.sku || input.slug,
    url,
    brand: {
      "@type": "Brand",
      name: brandName,
    },
    ...footwearSeoExtras(input.slug),
    offers: {
      "@type": "Offer",
      url,
      priceCurrency: currency,
      price,
      availability: input.inStock
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
      seller: {
        "@type": "Organization",
        name: BRAND_NAME,
        url: siteOrigin(),
      },
    },
  };
}

export type FaqJsonLdItem = {
  q: string;
  a: string;
};

/** Schema.org FAQPage JSON-LD for product / support FAQs. */
export function faqPageJsonLd(items: FaqJsonLdItem[]) {
  const mainEntity = items
    .map((item) => ({
      q: (item.q || "").trim(),
      a: (item.a || "").trim(),
    }))
    .filter((item) => item.q && item.a)
    .map((item) => ({
      "@type": "Question" as const,
      name: item.q,
      acceptedAnswer: {
        "@type": "Answer" as const,
        text: item.a,
      },
    }));

  if (mainEntity.length === 0) return null;

  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity,
  };
}

export type AggregateRatingInput = {
  count: number;
  average: number;
};

/**
 * Schema.org AggregateRating — only when there is at least one real approved review.
 * Returns null for empty / invalid stats so callers never emit placeholder ratings.
 */
export function aggregateRatingJsonLd(
  stats: AggregateRatingInput | null | undefined,
) {
  if (!stats) return null;
  const count = stats.count;
  const average = stats.average;
  if (!Number.isInteger(count) || count <= 0) return null;
  if (!Number.isFinite(average) || average < 1 || average > 5) return null;

  return {
    "@type": "AggregateRating" as const,
    ratingValue: Number(average.toFixed(1)),
    reviewCount: count,
    bestRating: 5,
    worstRating: 1,
  };
}

/** Organization + WebSite JSON-LD for the root layout. */
export function organizationWebsiteJsonLd(
  reviewStats?: AggregateRatingInput | null,
) {
  const aggregateRating = aggregateRatingJsonLd(reviewStats);
  const url = siteOrigin();
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${url}/#organization`,
        name: BRAND_NAME,
        legalName: BRAND_LEGAL_NAME,
        url,
        logo: absoluteUrl(BRAND_LOGO_PATH),
        sameAs: [...BRAND_SAME_AS],
        description: BRAND_DESCRIPTION,
        knowsAbout: [
          "3D-printed footwear",
          "3D-printed slides",
          "3D printed slides",
          "3D-printed shoes",
          "3D printed shoes",
          "3D printed clogs",
          "3D printed boots",
          "TPU lattice footwear",
          "3D printed shoe STL",
          "one-piece lattice slides",
        ],
        ...(aggregateRating ? { aggregateRating } : {}),
      },
      {
        "@type": "WebSite",
        "@id": `${url}/#website`,
        name: BRAND_NAME,
        alternateName: ["voronyz.com", "Voronyz 3D-Printed Footwear"],
        url,
        description: BRAND_DESCRIPTION,
        publisher: { "@id": `${url}/#organization` },
        inLanguage: "en-US",
        potentialAction: {
          "@type": "SearchAction",
          target: {
            "@type": "EntryPoint",
            urlTemplate: `${url}/products?q={search_term_string}`,
          },
          "query-input": "required name=search_term_string",
        },
      },
    ],
  };
}

/** Google Search Console HTML-tag verification token (content value only). */
export function googleSiteVerification(): string | undefined {
  const token = (
    process.env.GOOGLE_SITE_VERIFICATION ||
    process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION ||
    ""
  ).trim();
  return token || undefined;
}
