/**
 * Google Merchant Center product feed (RSS 2.0 + g: namespace).
 * Built from the TypeScript catalog — no DB required at request time.
 */
import {
  APPAREL_CATALOG,
  apparelPriceCentsForSelection,
  apparelSku,
  apparelVariantStock,
  getApparelImagesForColor,
  isApparelSizeAvailable,
  type ApparelCatalogItem,
} from "@/lib/apparel";
import {
  CELTIC_MIST_BRAND,
  CELTIC_MIST_PRICE_2OZ_CENTS,
  CELTIC_MIST_PRICE_4OZ_CENTS,
  CELTIC_MIST_PRODUCTS,
  CELTIC_MIST_SIZE_2OZ,
  CELTIC_MIST_SIZE_4OZ,
  type CelticMistProduct,
} from "@/lib/celticMist";
import {
  FOOTWEAR_CATALOG,
  SLIP_ONS_SIZES,
  SLIP_ONS_VARIANTS,
  type FootwearCatalogItem,
} from "@/lib/footwear";
import { FOOTWEAR_PRIMARY_COLORS } from "@/lib/footwearColors";
import {
  GATORS_PRIMARY_COLORS,
  GATORS_SIZES,
  GATORS_SLUG,
  GATORS_VARIANTS,
} from "@/lib/gators";
import { absoluteUrl, BRAND_NAME, siteOrigin } from "@/lib/seo";

/** Google product category IDs (taxonomy). */
const GPC_SHOES = "187";
const GPC_SHIRTS = "212";
const GPC_HOODIES = "212";
/** Home & Garden > Household Supplies > Air Fresheners */
const GPC_AIR_FRESHENERS = "606";

const FOOTWEAR_VARIANTS: Record<
  string,
  ReadonlyArray<{ color: string; sku: string; stock: number }>
> = {
  "v3-slides": [
    { color: "black", sku: "V3-BLK", stock: 999 },
    { color: "white", sku: "V3-WHT", stock: 999 },
    { color: "grey", sku: "V3-GRY", stock: 0 },
    { color: "green", sku: "V3-GRN", stock: 999 },
    { color: "pink", sku: "V3-PNK", stock: 0 },
    { color: "bisque", sku: "V3-TAN", stock: 0 },
  ],
  dragonfly: [
    { color: "black", sku: "DF-BLK", stock: 999 },
    { color: "white", sku: "DF-WHT", stock: 999 },
    { color: "green", sku: "DF-GRN", stock: 999 },
    { color: "pink", sku: "DF-PNK", stock: 0 },
    { color: "bisque", sku: "DF-TAN", stock: 0 },
  ],
  "slip-ons": [...SLIP_ONS_VARIANTS],
  [GATORS_SLUG]: [...GATORS_VARIANTS],
};

const FOOTWEAR_PRIMARY: Record<string, readonly string[]> = {
  "v3-slides": FOOTWEAR_PRIMARY_COLORS,
  dragonfly: FOOTWEAR_PRIMARY_COLORS,
  "slip-ons": FOOTWEAR_PRIMARY_COLORS,
  [GATORS_SLUG]: [...GATORS_PRIMARY_COLORS],
};

const FOOTWEAR_SIZES: Record<string, readonly string[]> = {
  "v3-slides": ["5", "6", "7", "8", "9", "10", "11", "12"],
  dragonfly: ["5", "6", "7", "8", "9", "10", "11", "12"],
  "slip-ons": [...SLIP_ONS_SIZES],
  [GATORS_SLUG]: [...GATORS_SIZES],
};

export type MerchantFeedItem = {
  id: string;
  title: string;
  description: string;
  link: string;
  image_link: string;
  additional_image_link?: string[];
  price: string;
  availability: "in_stock" | "out_of_stock" | "preorder";
  brand: string;
  condition: "new";
  google_product_category: string;
  item_group_id: string;
  color?: string;
  size?: string;
  gender?: "unisex" | "male" | "female";
  age_group?: "adult" | "kids";
  size_system?: "US";
  product_type?: string;
};

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function formatPriceUsd(cents: number): string {
  return `${(Math.max(0, cents) / 100).toFixed(2)} USD`;
}

function titleCaseColor(color: string): string {
  const key = color.trim().toLowerCase();
  if (!key) return color;
  if (key.startsWith("#")) return key.toUpperCase();
  return key.charAt(0).toUpperCase() + key.slice(1);
}

function footwearCategory(_slug: string): string {
  return GPC_SHOES;
}

function footwearProductType(slug: string): string {
  if (slug === "v3-slides") return "Apparel & Accessories > Shoes > Sandals";
  if (slug === GATORS_SLUG) return "Apparel & Accessories > Shoes > Clogs";
  return "Apparel & Accessories > Shoes";
}

function apparelCategory(item: ApparelCatalogItem): string {
  return item.subcategory === "sweaters" ? GPC_HOODIES : GPC_SHIRTS;
}

function apparelProductType(item: ApparelCatalogItem): string {
  if (item.subcategory === "sweaters") {
    return "Apparel & Accessories > Clothing > Shirts & Tops > Hoodies & Sweatshirts";
  }
  return "Apparel & Accessories > Clothing > Shirts & Tops";
}

function absoluteImage(path: string): string {
  return absoluteUrl(path);
}

function footwearFeedItems(item: FootwearCatalogItem): MerchantFeedItem[] {
  const primary = new Set(
    (FOOTWEAR_PRIMARY[item.slug] ?? ["black"]).map((c) => c.toLowerCase()),
  );
  const variants = (FOOTWEAR_VARIANTS[item.slug] ?? []).filter((v) =>
    primary.has(v.color.toLowerCase()),
  );
  const sizes = FOOTWEAR_SIZES[item.slug] ?? ["M"];
  const link = absoluteUrl(`/products/${item.slug}`);
  const images = item.images.map(absoluteImage);
  const image = images[0] || absoluteUrl("/logo.png");
  const additional = images.slice(1, 10);
  const gpc = footwearCategory(item.slug);
  const productType = footwearProductType(item.slug);
  const out: MerchantFeedItem[] = [];

  for (const variant of variants) {
    const colorLabel = titleCaseColor(variant.color);
    const availability =
      variant.stock > 0 ? ("in_stock" as const) : ("out_of_stock" as const);
    for (const size of sizes) {
      out.push({
        id: `${variant.sku}-US${size}`,
        title: `${BRAND_NAME} ${item.name} — ${colorLabel} / US ${size}`,
        description: item.description,
        link,
        image_link: image,
        additional_image_link: additional.length > 0 ? additional : undefined,
        price: formatPriceUsd(item.priceCents),
        availability,
        brand: BRAND_NAME,
        condition: "new",
        google_product_category: gpc,
        item_group_id: item.slug,
        color: colorLabel,
        size,
        gender: "unisex",
        age_group: "adult",
        size_system: "US",
        product_type: productType,
      });
    }
  }
  return out;
}

function apparelFeedItems(item: ApparelCatalogItem): MerchantFeedItem[] {
  if (item.comingSoon) return [];
  const link = absoluteUrl(`/products/${item.slug}`);
  const out: MerchantFeedItem[] = [];

  for (const color of item.colors) {
    const stock = apparelVariantStock(item, color);
    const colorLabel = titleCaseColor(color);
    const colorImages = getApparelImagesForColor(item, color).map(absoluteImage);
    const image = colorImages[0] || absoluteUrl(item.image);
    const additional = colorImages.slice(1, 10);
    const skuBase = apparelSku(item.skuPrefix, color);
    const availability =
      stock > 0 ? ("in_stock" as const) : ("out_of_stock" as const);

    for (const size of item.sizes) {
      const sizeOk = isApparelSizeAvailable(item, size);
      const priceCents = apparelPriceCentsForSelection(item, { color, size });
      out.push({
        id: `${skuBase}-${size}`,
        title: `${BRAND_NAME} ${item.name} — ${colorLabel} / ${size}`,
        description: item.description,
        link,
        image_link: image,
        additional_image_link: additional.length > 0 ? additional : undefined,
        price: formatPriceUsd(priceCents),
        availability: sizeOk && stock > 0 ? availability : "out_of_stock",
        brand: BRAND_NAME,
        condition: "new",
        google_product_category: apparelCategory(item),
        item_group_id: item.slug,
        color: colorLabel,
        size,
        gender: "unisex",
        age_group: "adult",
        size_system: "US",
        product_type: apparelProductType(item),
      });
    }
  }
  return out;
}

function celticMistFeedItems(item: CelticMistProduct): MerchantFeedItem[] {
  const link = absoluteUrl(`/products/${item.slug}`);
  const images = item.images.map(absoluteImage);
  const image = images[0] || absoluteUrl(item.thumbnail);
  const additional = images.slice(1, 10);
  const colorLabel = item.noteLabel;
  const sku = item.variants[0]?.sku || item.slug.toUpperCase();
  const stock = item.variants[0]?.stock ?? 0;
  const availability =
    stock > 0 ? ("in_stock" as const) : ("out_of_stock" as const);
  const productType =
    "Health & Beauty > Personal Care > Cosmetics > Perfume & Cologne";
  const sizes: Array<{ size: string; priceCents: number; idSuffix: string }> = [
    {
      size: CELTIC_MIST_SIZE_2OZ,
      priceCents: CELTIC_MIST_PRICE_2OZ_CENTS,
      idSuffix: "2OZ",
    },
    {
      size: CELTIC_MIST_SIZE_4OZ,
      priceCents: CELTIC_MIST_PRICE_4OZ_CENTS,
      idSuffix: "4OZ",
    },
  ];

  return sizes.map(({ size, priceCents, idSuffix }) => ({
    id: `${sku}-${idSuffix}`,
    title: `${BRAND_NAME} ${CELTIC_MIST_BRAND} ${item.name} — ${size}`,
    description: item.description,
    link,
    image_link: image,
    additional_image_link: additional.length > 0 ? additional : undefined,
    price: formatPriceUsd(priceCents),
    availability,
    brand: BRAND_NAME,
    condition: "new" as const,
    google_product_category: GPC_AIR_FRESHENERS,
    item_group_id: item.slug,
    color: colorLabel,
    size,
    gender: "unisex" as const,
    age_group: "adult" as const,
    product_type: productType,
  }));
}

/** All Merchant Center items from the live shop catalog. */
export function buildGoogleMerchantItems(): MerchantFeedItem[] {
  const footwear = FOOTWEAR_CATALOG.flatMap(footwearFeedItems);
  const apparel = APPAREL_CATALOG.flatMap(apparelFeedItems);
  const celticMist = CELTIC_MIST_PRODUCTS.flatMap(celticMistFeedItems);
  return [...footwear, ...apparel, ...celticMist];
}

function itemToXml(item: MerchantFeedItem): string {
  const lines = [
    "    <item>",
    `      <g:id>${escapeXml(item.id)}</g:id>`,
    `      <g:title>${escapeXml(item.title)}</g:title>`,
    `      <g:description>${escapeXml(item.description)}</g:description>`,
    `      <g:link>${escapeXml(item.link)}</g:link>`,
    `      <g:image_link>${escapeXml(item.image_link)}</g:image_link>`,
  ];
  for (const extra of item.additional_image_link ?? []) {
    lines.push(
      `      <g:additional_image_link>${escapeXml(extra)}</g:additional_image_link>`,
    );
  }
  lines.push(
    `      <g:availability>${item.availability}</g:availability>`,
    `      <g:price>${escapeXml(item.price)}</g:price>`,
    `      <g:brand>${escapeXml(item.brand)}</g:brand>`,
    `      <g:condition>${item.condition}</g:condition>`,
    `      <g:google_product_category>${escapeXml(item.google_product_category)}</g:google_product_category>`,
    `      <g:item_group_id>${escapeXml(item.item_group_id)}</g:item_group_id>`,
  );
  if (item.product_type) {
    lines.push(`      <g:product_type>${escapeXml(item.product_type)}</g:product_type>`);
  }
  if (item.color) {
    lines.push(`      <g:color>${escapeXml(item.color)}</g:color>`);
  }
  if (item.size) {
    lines.push(`      <g:size>${escapeXml(item.size)}</g:size>`);
  }
  if (item.size_system) {
    lines.push(`      <g:size_system>${item.size_system}</g:size_system>`);
  }
  if (item.gender) {
    lines.push(`      <g:gender>${item.gender}</g:gender>`);
  }
  if (item.age_group) {
    lines.push(`      <g:age_group>${item.age_group}</g:age_group>`);
  }
  lines.push("    </item>");
  return lines.join("\n");
}

/** Full RSS 2.0 document for Google Merchant Center. */
export function buildGoogleMerchantFeedXml(): string {
  const origin = siteOrigin();
  const items = buildGoogleMerchantItems();
  const body = items.map(itemToXml).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>${escapeXml(BRAND_NAME)} Product Feed</title>
    <link>${escapeXml(origin)}</link>
    <description>Google Merchant Center product feed for ${escapeXml(BRAND_NAME)} 3D-printed footwear, apparel, and Celtic Mist.</description>
${body}
  </channel>
</rss>
`;
}
