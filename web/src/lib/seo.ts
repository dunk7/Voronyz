import { getSiteOrigin } from "@/lib/discountLinks";

export const BRAND_NAME = "Voronyz";
export const BRAND_LEGAL_NAME = "Voronyz";
export const BRAND_TAGLINE = "Advanced 3D Printed Footwear";
export const BRAND_DESCRIPTION =
  "Futuristic footwear engineered with 3D scanning, TPU lattices, and performance uppers. Shop the V3 Slides and more.";

export const BRAND_SAME_AS = [
  "https://instagram.com/voronyz",
  "https://www.tiktok.com/@voronyz",
  "https://x.com/voronyz",
] as const;

export const BRAND_LOGO_PATH = "/logo.png";
export const DEFAULT_OG_IMAGE_PATH =
  "/products/v3-slides/InShot_20260212_194352014.jpg";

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

/** Schema.org Product JSON-LD for a product detail page. */
export function productJsonLd(input: ProductOfferInput) {
  const currency = (input.currency || "USD").toUpperCase();
  const images = input.images
    .filter(Boolean)
    .map((src) => absoluteUrl(src));
  const url = absoluteUrl(`/products/${input.slug}`);
  const price = (Math.max(0, input.priceCents) / 100).toFixed(2);

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: input.name,
    description: input.description,
    image: images.length > 0 ? images : [absoluteUrl(DEFAULT_OG_IMAGE_PATH)],
    sku: input.sku || input.slug,
    brand: {
      "@type": "Brand",
      name: input.brandName || BRAND_NAME,
    },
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
      },
    },
  };
}

/** Organization + WebSite JSON-LD for the root layout. */
export function organizationWebsiteJsonLd() {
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
      },
      {
        "@type": "WebSite",
        "@id": `${url}/#website`,
        name: BRAND_NAME,
        url,
        description: BRAND_DESCRIPTION,
        publisher: { "@id": `${url}/#organization` },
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
