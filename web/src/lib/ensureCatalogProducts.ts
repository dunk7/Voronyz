import { prisma } from "@/lib/prisma";
import {
  TRAIL_MIX_DESCRIPTION_SHORT,
  TRAIL_MIX_FLAVOR_IDS,
  TRAIL_MIX_IMAGES,
  TRAIL_MIX_NAME,
  TRAIL_MIX_PRICE_CENTS,
  TRAIL_MIX_SIZES,
  TRAIL_MIX_SLUG,
  TRAIL_MIX_VARIANTS,
} from "@/lib/trailMix";
import {
  CELTIC_MIST_PRICE_2OZ_CENTS,
  CELTIC_MIST_PRODUCTS,
  CELTIC_MIST_SIZES,
  LEGACY_AINE_FERN_SLUG,
} from "@/lib/celticMist";
import {
  GATORS_DESCRIPTION_SHORT,
  GATORS_IMAGES,
  GATORS_NAME,
  GATORS_PRICE_CENTS,
  GATORS_PRIMARY_COLORS,
  GATORS_SIZES,
  GATORS_SLUG,
  GATORS_VARIANTS,
} from "@/lib/gators";
import {
  FILAMENT_DESCRIPTION_SHORT,
  FILAMENT_IMAGES,
  FILAMENT_NAME,
  FILAMENT_PRICE_CENTS,
  FILAMENT_PRIMARY_COLORS,
  FILAMENT_SIZES,
  FILAMENT_SLUG,
  FILAMENT_VARIANTS,
} from "@/lib/filament";
import {
  STL_FILES_DESCRIPTION_SHORT,
  STL_FILES_IMAGES,
  STL_FILES_NAME,
  STL_FILES_PRICE_CENTS,
  STL_FILES_PRIMARY_COLORS,
  STL_FILES_SIZES,
  STL_FILES_SLUG,
  STL_FILES_VARIANTS,
} from "@/lib/stlFiles";
import { LATTICE_INSOLES_SLUG } from "@/lib/latticeInsoles";
import {
  APPAREL_CATALOG,
  APPAREL_CATEGORY,
  OBSOLETE_APPAREL_SLUGS,
  apparelPriceCentsForSelection,
  apparelSku,
  apparelVariantStock,
  getApparelImages,
} from "@/lib/apparel";
import {
  ALIEN_RUNNERS_PRICE_CENTS,
  APOCALYPSE_BOOTS_PRICE_CENTS,
  DRAGONFLY_PRICE_CENTS,
  FOOTWEAR_CATALOG,
  LOAFERS_SLUG,
  T_REXES_COMING_SOON,
  T_REXES_PRICE_CENTS,
  T_REXES_SLUG,
} from "@/lib/footwear";
import { syncTanFootwearVariantStock } from "@/lib/tanFootwearStock";

/**
 * Self-heal Product.category / Product.subcategory when the apparel migration
 * has not been applied yet. Without these columns every Prisma product query
 * 500s (empty footwear grids + broken product pages).
 */
export async function ensureProductCategoryColumns(): Promise<void> {
  await prisma.$executeRawUnsafe(
    `ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "category" TEXT`,
  );
  await prisma.$executeRawUnsafe(
    `ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "subcategory" TEXT`,
  );
  await prisma.$executeRawUnsafe(
    `CREATE INDEX IF NOT EXISTS "Product_category_idx" ON "Product"("category")`,
  );
  await prisma.$executeRawUnsafe(
    `CREATE INDEX IF NOT EXISTS "Product_category_subcategory_idx" ON "Product"("category", "subcategory")`,
  );
}

const FOOTWEAR_VARIANTS: Record<
  string,
  ReadonlyArray<{ color: string; sku: string; stock: number; priceCents?: number }>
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
    { color: "black", sku: "DF-BLK", stock: 999, priceCents: DRAGONFLY_PRICE_CENTS },
    { color: "white", sku: "DF-WHT", stock: 999, priceCents: DRAGONFLY_PRICE_CENTS },
    { color: "green", sku: "DF-GRN", stock: 999, priceCents: DRAGONFLY_PRICE_CENTS },
    { color: "red", sku: "DF-RED", stock: 0, priceCents: DRAGONFLY_PRICE_CENTS },
    { color: "#007FFF", sku: "DF-AZR", stock: 0, priceCents: DRAGONFLY_PRICE_CENTS },
    { color: "pink", sku: "DF-PNK", stock: 0, priceCents: DRAGONFLY_PRICE_CENTS },
    { color: "bisque", sku: "DF-TAN", stock: 0, priceCents: DRAGONFLY_PRICE_CENTS },
  ],
  "slip-ons": [
    { color: "black", sku: "SO-BLK", stock: 999 },
    { color: "grey", sku: "SO-GRY", stock: 0 },
    { color: "white", sku: "SO-WHT", stock: 999 },
    { color: "orange", sku: "SO-ORG", stock: 0 },
    { color: "green", sku: "SO-GRN", stock: 999 },
    { color: "pink", sku: "SO-PNK", stock: 0 },
    { color: "bisque", sku: "SO-TAN", stock: 0 },
  ],
  [LOAFERS_SLUG]: [
    { color: "black", sku: "LF-BLK", stock: 999 },
    { color: "grey", sku: "LF-GRY", stock: 0 },
    { color: "white", sku: "LF-WHT", stock: 999 },
    { color: "orange", sku: "LF-ORG", stock: 0 },
    { color: "green", sku: "LF-GRN", stock: 999 },
    { color: "pink", sku: "LF-PNK", stock: 0 },
    { color: "bisque", sku: "LF-TAN", stock: 0 },
  ],
  "apocalypse-boots": [
    { color: "black", sku: "AB-BLK", stock: 999, priceCents: APOCALYPSE_BOOTS_PRICE_CENTS },
    { color: "white", sku: "AB-WHT", stock: 999, priceCents: APOCALYPSE_BOOTS_PRICE_CENTS },
    { color: "green", sku: "AB-GRN", stock: 999, priceCents: APOCALYPSE_BOOTS_PRICE_CENTS },
  ],
  "alien-runners": [
    { color: "black", sku: "AR-BLK", stock: 999, priceCents: ALIEN_RUNNERS_PRICE_CENTS },
    { color: "white", sku: "AR-WHT", stock: 999, priceCents: ALIEN_RUNNERS_PRICE_CENTS },
    { color: "green", sku: "AR-GRN", stock: 999, priceCents: ALIEN_RUNNERS_PRICE_CENTS },
  ],
  [T_REXES_SLUG]: [
    {
      color: "black",
      sku: "TX-BLK",
      stock: T_REXES_COMING_SOON ? 0 : 999,
      priceCents: T_REXES_PRICE_CENTS || undefined,
    },
    {
      color: "white",
      sku: "TX-WHT",
      stock: T_REXES_COMING_SOON ? 0 : 999,
      priceCents: T_REXES_PRICE_CENTS || undefined,
    },
    {
      color: "green",
      sku: "TX-GRN",
      stock: T_REXES_COMING_SOON ? 0 : 999,
      priceCents: T_REXES_PRICE_CENTS || undefined,
    },
  ],
};

/** Colors shown on PDPs / listings — Black, White, Alien Green only (Pink/Tan hidden). */
const FOOTWEAR_COLORS: Record<string, string[]> = {
  "v3-slides": ["black", "green", "white"],
  dragonfly: ["black", "green", "white"],
  "slip-ons": ["black", "green", "white"],
  [LOAFERS_SLUG]: ["black", "green", "white"],
  "apocalypse-boots": ["black", "green", "white"],
  "alien-runners": ["black", "green", "white"],
  [T_REXES_SLUG]: ["black", "green", "white"],
};

/** Dragonfly lace colors — Black / Alien Green / White only (no Pink). */
const FOOTWEAR_SECONDARY: Record<string, string[]> = {
  dragonfly: ["black", "green", "white"],
};

const FOOTWEAR_SIZES = ["5", "6", "7", "8", "9", "10", "11", "12"];

/** Idempotently upsert core footwear so listings/PDPs work without a manual seed. */
export async function ensureFootwearProducts(): Promise<void> {
  for (const item of FOOTWEAR_CATALOG) {
    if (item.slug === GATORS_SLUG) continue; // handled by ensureGators
    if (item.slug === LATTICE_INSOLES_SLUG) continue; // handled by ensureLatticeInsoles

    const variants = FOOTWEAR_VARIANTS[item.slug] ?? [];
    const primaryColors = FOOTWEAR_COLORS[item.slug] ?? ["black"];
    const secondaryColors = FOOTWEAR_SECONDARY[item.slug] ?? [];
    const existing = await prisma.product.findUnique({ where: { slug: item.slug } });

    if (!existing) {
      await prisma.product.create({
        data: {
          slug: item.slug,
          name: item.name,
          description: item.description,
          priceCents: item.priceCents,
          currency: "usd",
          category: "footwear",
          images: item.images,
          primaryColors,
          secondaryColors,
          sizes: FOOTWEAR_SIZES,
          variants: {
            create: variants.map((v) => ({
              color: v.color,
              sku: v.sku,
              stock: v.stock,
              priceCents: v.priceCents ?? null,
            })),
          },
        },
      });
      continue;
    }

    await prisma.product.update({
      where: { id: existing.id },
      data: {
        name: item.name,
        description: item.description,
        priceCents: item.priceCents,
        category: "footwear",
        images: item.images,
        primaryColors,
        secondaryColors,
        sizes: FOOTWEAR_SIZES,
      },
    });

    for (const v of variants) {
      await prisma.variant.upsert({
        where: { sku: v.sku },
        update: { stock: v.stock, color: v.color, priceCents: v.priceCents ?? null },
        create: {
          product: { connect: { id: existing.id } },
          color: v.color,
          sku: v.sku,
          stock: v.stock,
          priceCents: v.priceCents ?? null,
        },
      });
    }
  }
}



/** Keep footwear color stock in sync without requiring a manual seed run. */
type FootwearStockVariant = {
  color: string;
  sku: string;
  stock: number;
  priceCents?: number;
};

const FOOTWEAR_STOCK_SYNC: Array<{
  slug: string;
  variants: FootwearStockVariant[];
}> = [
  {
    slug: "v3-slides",
    variants: [
      { color: "black", sku: "V3-BLK", stock: 999 },
      { color: "white", sku: "V3-WHT", stock: 999 },
      { color: "grey", sku: "V3-GRY", stock: 0 },
      { color: "green", sku: "V3-GRN", stock: 999 },
      { color: "pink", sku: "V3-PNK", stock: 0 },
      { color: "bisque", sku: "V3-TAN", stock: 0 },
    ],
  },
  {
    slug: "dragonfly",
    variants: [
      { color: "black", sku: "DF-BLK", stock: 999, priceCents: DRAGONFLY_PRICE_CENTS },
      { color: "white", sku: "DF-WHT", stock: 999, priceCents: DRAGONFLY_PRICE_CENTS },
      { color: "green", sku: "DF-GRN", stock: 999, priceCents: DRAGONFLY_PRICE_CENTS },
      { color: "red", sku: "DF-RED", stock: 0, priceCents: DRAGONFLY_PRICE_CENTS },
      { color: "#007FFF", sku: "DF-AZR", stock: 0, priceCents: DRAGONFLY_PRICE_CENTS },
      { color: "pink", sku: "DF-PNK", stock: 0, priceCents: DRAGONFLY_PRICE_CENTS },
      { color: "bisque", sku: "DF-TAN", stock: 0, priceCents: DRAGONFLY_PRICE_CENTS },
    ],
  },
  {
    slug: "slip-ons",
    variants: [
      { color: "black", sku: "SO-BLK", stock: 999 },
      { color: "grey", sku: "SO-GRY", stock: 0 },
      { color: "white", sku: "SO-WHT", stock: 999 },
      { color: "orange", sku: "SO-ORG", stock: 0 },
      { color: "green", sku: "SO-GRN", stock: 999 },
      { color: "pink", sku: "SO-PNK", stock: 0 },
      { color: "bisque", sku: "SO-TAN", stock: 0 },
    ],
  },
  {
    slug: LOAFERS_SLUG,
    variants: [
      { color: "black", sku: "LF-BLK", stock: 999 },
      { color: "grey", sku: "LF-GRY", stock: 0 },
      { color: "white", sku: "LF-WHT", stock: 999 },
      { color: "orange", sku: "LF-ORG", stock: 0 },
      { color: "green", sku: "LF-GRN", stock: 999 },
      { color: "pink", sku: "LF-PNK", stock: 0 },
      { color: "bisque", sku: "LF-TAN", stock: 0 },
    ],
  },
  {
    slug: "apocalypse-boots",
    variants: [
      { color: "black", sku: "AB-BLK", stock: 999, priceCents: APOCALYPSE_BOOTS_PRICE_CENTS },
      { color: "white", sku: "AB-WHT", stock: 999, priceCents: APOCALYPSE_BOOTS_PRICE_CENTS },
      { color: "green", sku: "AB-GRN", stock: 999, priceCents: APOCALYPSE_BOOTS_PRICE_CENTS },
    ],
  },
  {
    slug: "alien-runners",
    variants: [
      { color: "black", sku: "AR-BLK", stock: 999, priceCents: ALIEN_RUNNERS_PRICE_CENTS },
      { color: "white", sku: "AR-WHT", stock: 999, priceCents: ALIEN_RUNNERS_PRICE_CENTS },
      { color: "green", sku: "AR-GRN", stock: 999, priceCents: ALIEN_RUNNERS_PRICE_CENTS },
    ],
  },
  {
    slug: T_REXES_SLUG,
    variants: [
      {
        color: "black",
        sku: "TX-BLK",
        stock: T_REXES_COMING_SOON ? 0 : 999,
        priceCents: T_REXES_PRICE_CENTS || undefined,
      },
      {
        color: "white",
        sku: "TX-WHT",
        stock: T_REXES_COMING_SOON ? 0 : 999,
        priceCents: T_REXES_PRICE_CENTS || undefined,
      },
      {
        color: "green",
        sku: "TX-GRN",
        stock: T_REXES_COMING_SOON ? 0 : 999,
        priceCents: T_REXES_PRICE_CENTS || undefined,
      },
    ],
  },
];

async function ensureFootwearStock(): Promise<void> {
  for (const product of FOOTWEAR_STOCK_SYNC) {
    const existing = await prisma.product.findUnique({ where: { slug: product.slug } });
    if (!existing) continue;

    for (const variant of product.variants) {
      await prisma.variant.upsert({
        where: { sku: variant.sku },
        update: {
          stock: variant.stock,
          ...(variant.priceCents !== undefined ? { priceCents: variant.priceCents } : {}),
        },
        create: {
          product: { connect: { id: existing.id } },
          color: variant.color,
          sku: variant.sku,
          stock: variant.stock,
          ...(variant.priceCents !== undefined ? { priceCents: variant.priceCents } : {}),
        },
      });
    }
  }
}

/** Remove the retired Magikid Shoes listing (and any cart rows pointing at it). */
export async function removeMagikidShoes(): Promise<void> {
  const existing = await prisma.product.findUnique({
    where: { slug: "magikid-shoes" },
    select: { id: true },
  });
  if (!existing) return;

  const variants = await prisma.variant.findMany({
    where: { productId: existing.id },
    select: { id: true },
  });
  const variantIds = variants.map((variant) => variant.id);
  if (variantIds.length > 0) {
    await prisma.cartItem.deleteMany({
      where: { variantId: { in: variantIds } },
    });
    await prisma.variant.deleteMany({
      where: { id: { in: variantIds } },
    });
  }
  await prisma.product.delete({ where: { id: existing.id } });
}

/** Remove the retired Glock 43x Holster listing (and any cart rows pointing at it). */
export async function removeGunHolster(): Promise<void> {
  const existing = await prisma.product.findUnique({
    where: { slug: "gun-holster" },
    select: { id: true },
  });
  if (!existing) return;

  const variants = await prisma.variant.findMany({
    where: { productId: existing.id },
    select: { id: true },
  });
  const variantIds = variants.map((variant) => variant.id);
  if (variantIds.length > 0) {
    await prisma.cartItem.deleteMany({
      where: { variantId: { in: variantIds } },
    });
    await prisma.variant.deleteMany({
      where: { id: { in: variantIds } },
    });
  }
  await prisma.product.delete({ where: { id: existing.id } });
}

/** Idempotently upsert Antioxidant Trail Mix so it appears without a manual seed run. */
export async function ensureTrailMix(): Promise<void> {
  let existing = await prisma.product.findUnique({ where: { slug: TRAIL_MIX_SLUG } });

  if (!existing) {
    try {
      await prisma.product.create({
        data: {
          slug: TRAIL_MIX_SLUG,
          name: TRAIL_MIX_NAME,
          description: TRAIL_MIX_DESCRIPTION_SHORT,
          priceCents: TRAIL_MIX_PRICE_CENTS,
          currency: "usd",
          images: [...TRAIL_MIX_IMAGES],
          primaryColors: [...TRAIL_MIX_FLAVOR_IDS],
          secondaryColors: [],
          sizes: [...TRAIL_MIX_SIZES],
          variants: {
            create: TRAIL_MIX_VARIANTS.map((v) => ({ ...v })),
          },
        },
      });
      return;
    } catch (error) {
      // Concurrent serverless creates can race on unique slug/sku — recover and update.
      existing = await prisma.product.findUnique({ where: { slug: TRAIL_MIX_SLUG } });
      if (!existing) throw error;
    }
  }

  await prisma.product.update({
    where: { id: existing.id },
    data: {
      name: TRAIL_MIX_NAME,
      description: TRAIL_MIX_DESCRIPTION_SHORT,
      priceCents: TRAIL_MIX_PRICE_CENTS,
      images: [...TRAIL_MIX_IMAGES],
      primaryColors: [...TRAIL_MIX_FLAVOR_IDS],
      secondaryColors: [],
      sizes: [...TRAIL_MIX_SIZES],
    },
  });

  for (const v of TRAIL_MIX_VARIANTS) {
    await prisma.variant.upsert({
      where: { sku: v.sku },
      update: { stock: v.stock, color: v.color },
      create: {
        product: { connect: { id: existing.id } },
        color: v.color,
        sku: v.sku,
        stock: v.stock,
      },
    });
  }

  const keepSkus = TRAIL_MIX_VARIANTS.map((v) => v.sku);
  await prisma.variant.deleteMany({
    where: {
      productId: existing.id,
      sku: { notIn: [...keepSkus] },
    },
  });
}

/** Remove the retired Collaborative Keychain listing (and any cart rows pointing at it). */
export async function removeKeychain(): Promise<void> {
  const obsolete = await prisma.product.findMany({
    where: { slug: { in: ["keychain", "violette-ponybead-animals"] } },
    select: { id: true },
  });
  const obsoleteIds = obsolete.map((product) => product.id);
  if (obsoleteIds.length === 0) return;

  const variants = await prisma.variant.findMany({
    where: { productId: { in: obsoleteIds } },
    select: { id: true },
  });
  const variantIds = variants.map((variant) => variant.id);
  if (variantIds.length > 0) {
    await prisma.cartItem.deleteMany({
      where: { variantId: { in: variantIds } },
    });
    await prisma.variant.deleteMany({
      where: { id: { in: variantIds } },
    });
  }
  await prisma.product.deleteMany({
    where: { id: { in: obsoleteIds } },
  });
}

/** Remove retired Áine & Fern listing once Celtic Mist products are live. */
export async function removeLegacyAineFernMist(): Promise<void> {
  const existing = await prisma.product.findUnique({
    where: { slug: LEGACY_AINE_FERN_SLUG },
    include: { variants: { select: { id: true } } },
  });
  if (!existing) return;
  const variantIds = existing.variants.map((v) => v.id);
  if (variantIds.length > 0) {
    await prisma.cartItem.deleteMany({ where: { variantId: { in: variantIds } } });
    await prisma.variant.deleteMany({ where: { id: { in: variantIds } } });
  }
  await prisma.product.delete({ where: { id: existing.id } });
}

/** Idempotently upsert Celtic Mist sprays so Collaborative shows them without a manual seed. */
export async function ensureCelticMistProducts(): Promise<void> {
  await removeLegacyAineFernMist();

  for (const item of CELTIC_MIST_PRODUCTS) {
    let existing = await prisma.product.findUnique({ where: { slug: item.slug } });

    if (!existing) {
      try {
        await prisma.product.create({
          data: {
            slug: item.slug,
            name: item.name,
            description: item.descriptionShort,
            priceCents: CELTIC_MIST_PRICE_2OZ_CENTS,
            currency: "usd",
            images: [...item.images],
            primaryColors: [...item.primaryColors],
            secondaryColors: [],
            sizes: [...CELTIC_MIST_SIZES],
            variants: {
              create: item.variants.map((v) => ({ ...v })),
            },
          },
        });
        continue;
      } catch (error) {
        existing = await prisma.product.findUnique({ where: { slug: item.slug } });
        if (!existing) throw error;
      }
    }

    await prisma.product.update({
      where: { id: existing.id },
      data: {
        name: item.name,
        description: item.descriptionShort,
        priceCents: CELTIC_MIST_PRICE_2OZ_CENTS,
        images: [...item.images],
        primaryColors: [...item.primaryColors],
        secondaryColors: [],
        sizes: [...CELTIC_MIST_SIZES],
      },
    });

    for (const v of item.variants) {
      await prisma.variant.upsert({
        where: { sku: v.sku },
        update: { stock: v.stock, color: v.color },
        create: {
          product: { connect: { id: existing.id } },
          color: v.color,
          sku: v.sku,
          stock: v.stock,
        },
      });
    }

    const keepSkus = item.variants.map((v) => v.sku);
    await prisma.variant.deleteMany({
      where: {
        productId: existing.id,
        sku: { notIn: [...keepSkus] },
      },
    });
  }
}

/** Idempotently upsert The Gators so the listing appears without a manual seed run. */
export async function ensureGators(): Promise<void> {
  const existing = await prisma.product.findUnique({ where: { slug: GATORS_SLUG } });

  if (!existing) {
    await prisma.product.create({
      data: {
        slug: GATORS_SLUG,
        name: GATORS_NAME,
        description: GATORS_DESCRIPTION_SHORT,
        priceCents: GATORS_PRICE_CENTS,
        currency: "usd",
        images: [...GATORS_IMAGES],
        primaryColors: [...GATORS_PRIMARY_COLORS],
        secondaryColors: [],
        sizes: [...GATORS_SIZES],
        variants: {
          create: GATORS_VARIANTS.map((v) => ({ ...v })),
        },
      },
    });
    return;
  }

  await prisma.product.update({
    where: { id: existing.id },
    data: {
      name: GATORS_NAME,
      description: GATORS_DESCRIPTION_SHORT,
      priceCents: GATORS_PRICE_CENTS,
      images: [...GATORS_IMAGES],
      primaryColors: [...GATORS_PRIMARY_COLORS],
      secondaryColors: [],
      sizes: [...GATORS_SIZES],
    },
  });

  for (const v of GATORS_VARIANTS) {
    await prisma.variant.upsert({
      where: { sku: v.sku },
      update: { stock: v.stock, color: v.color },
      create: {
        product: { connect: { id: existing.id } },
        color: v.color,
        sku: v.sku,
        stock: v.stock,
      },
    });
  }

  const keepSkus = GATORS_VARIANTS.map((v) => v.sku);
  await prisma.variant.deleteMany({
    where: {
      productId: existing.id,
      sku: { notIn: [...keepSkus] },
    },
  });
}

/** Idempotently upsert TPU-90A Filament so the Engineering listing appears without a manual seed. */
export async function ensureFilament(): Promise<void> {
  let existing = await prisma.product.findUnique({ where: { slug: FILAMENT_SLUG } });

  if (!existing) {
    try {
      await prisma.product.create({
        data: {
          slug: FILAMENT_SLUG,
          name: FILAMENT_NAME,
          description: FILAMENT_DESCRIPTION_SHORT,
          priceCents: FILAMENT_PRICE_CENTS,
          currency: "usd",
          images: [...FILAMENT_IMAGES],
          primaryColors: [...FILAMENT_PRIMARY_COLORS],
          secondaryColors: [],
          sizes: [...FILAMENT_SIZES],
          variants: {
            create: FILAMENT_VARIANTS.map((v) => ({ ...v })),
          },
        },
      });
      return;
    } catch (error) {
      existing = await prisma.product.findUnique({ where: { slug: FILAMENT_SLUG } });
      if (!existing) throw error;
    }
  }

  await prisma.product.update({
    where: { id: existing.id },
    data: {
      name: FILAMENT_NAME,
      description: FILAMENT_DESCRIPTION_SHORT,
      priceCents: FILAMENT_PRICE_CENTS,
      images: [...FILAMENT_IMAGES],
      primaryColors: [...FILAMENT_PRIMARY_COLORS],
      secondaryColors: [],
      sizes: [...FILAMENT_SIZES],
    },
  });

  for (const v of FILAMENT_VARIANTS) {
    await prisma.variant.upsert({
      where: { sku: v.sku },
      update: { stock: v.stock, color: v.color, priceCents: v.priceCents },
      create: {
        product: { connect: { id: existing.id } },
        color: v.color,
        sku: v.sku,
        stock: v.stock,
        priceCents: v.priceCents,
      },
    });
  }

  const keepSkus = FILAMENT_VARIANTS.map((v) => v.sku);
  await prisma.variant.deleteMany({
    where: {
      productId: existing.id,
      sku: { notIn: [...keepSkus] },
    },
  });
}

/** Idempotently upsert the Engineering STL file listing. */
export async function ensureStlFiles(): Promise<void> {
  let existing = await prisma.product.findUnique({ where: { slug: STL_FILES_SLUG } });

  if (!existing) {
    try {
      await prisma.product.create({
        data: {
          slug: STL_FILES_SLUG,
          name: STL_FILES_NAME,
          description: STL_FILES_DESCRIPTION_SHORT,
          priceCents: STL_FILES_PRICE_CENTS,
          currency: "usd",
          images: [...STL_FILES_IMAGES],
          primaryColors: [...STL_FILES_PRIMARY_COLORS],
          secondaryColors: [],
          sizes: [...STL_FILES_SIZES],
          variants: {
            create: STL_FILES_VARIANTS.map((v) => ({ ...v })),
          },
        },
      });
      return;
    } catch (error) {
      existing = await prisma.product.findUnique({ where: { slug: STL_FILES_SLUG } });
      if (!existing) throw error;
    }
  }

  await prisma.product.update({
    where: { id: existing.id },
    data: {
      name: STL_FILES_NAME,
      description: STL_FILES_DESCRIPTION_SHORT,
      priceCents: STL_FILES_PRICE_CENTS,
      images: [...STL_FILES_IMAGES],
      primaryColors: [...STL_FILES_PRIMARY_COLORS],
      secondaryColors: [],
      sizes: [...STL_FILES_SIZES],
    },
  });

  for (const v of STL_FILES_VARIANTS) {
    await prisma.variant.upsert({
      where: { sku: v.sku },
      update: {
        stock: v.stock,
        color: v.color,
        priceCents: v.priceCents,
      },
      create: {
        product: { connect: { id: existing.id } },
        color: v.color,
        sku: v.sku,
        stock: v.stock,
        priceCents: v.priceCents,
      },
    });
  }

  // Drop retired STL flavors (e.g. Gators) and any other stale SKUs.
  const keepSkus = STL_FILES_VARIANTS.map((v) => v.sku);
  await prisma.variant.deleteMany({
    where: {
      productId: existing.id,
      sku: { notIn: [...keepSkus] },
    },
  });
  // Explicit Gators cleanup in case SKU casing drifted historically.
  await prisma.variant.deleteMany({
    where: {
      productId: existing.id,
      OR: [
        { sku: "STL-GATORS" },
        { sku: "STL-gators" },
        { color: "gators" },
      ],
    },
  });
}

/** Remove Lattice Insoles from the live catalog (listing retired). */
export async function removeLatticeInsoles(): Promise<void> {
  const existing = await prisma.product.findUnique({
    where: { slug: LATTICE_INSOLES_SLUG },
    select: { id: true },
  });
  if (!existing) return;

  const variants = await prisma.variant.findMany({
    where: { productId: existing.id },
    select: { id: true },
  });
  const variantIds = variants.map((v) => v.id);
  if (variantIds.length > 0) {
    await prisma.cartItem.deleteMany({ where: { variantId: { in: variantIds } } });
    await prisma.variant.deleteMany({ where: { id: { in: variantIds } } });
  }
  await prisma.product.delete({ where: { id: existing.id } });
}

/** @deprecated Use removeLatticeInsoles — listing retired. */
export async function ensureLatticeInsoles(): Promise<void> {
  await removeLatticeInsoles();
}

/** Drop removed apparel products (and their variants/cart rows) from the DB. */
export async function purgeObsoleteApparelProducts(): Promise<void> {
  const obsoleteSlugs = [...OBSOLETE_APPAREL_SLUGS];
  if (obsoleteSlugs.length === 0) return;

  const obsolete = await prisma.product.findMany({
    where: { slug: { in: obsoleteSlugs } },
    select: { id: true },
  });
  const obsoleteIds = obsolete.map((product) => product.id);
  if (obsoleteIds.length === 0) return;

  const variants = await prisma.variant.findMany({
    where: { productId: { in: obsoleteIds } },
    select: { id: true },
  });
  const variantIds = variants.map((variant) => variant.id);
  if (variantIds.length > 0) {
    await prisma.cartItem.deleteMany({
      where: { variantId: { in: variantIds } },
    });
    await prisma.variant.deleteMany({
      where: { id: { in: variantIds } },
    });
  }
  await prisma.product.deleteMany({
    where: { id: { in: obsoleteIds } },
  });
}

/** Remove the retired RC Car Stickers listing (and cart rows) so it cannot resurface. */
export async function removeRcCarStickers(): Promise<void> {
  const existing = await prisma.product.findUnique({
    where: { slug: "voronyz-rc-car-stickers" },
    select: { id: true },
  });
  if (!existing) return;

  const variants = await prisma.variant.findMany({
    where: { productId: existing.id },
    select: { id: true },
  });
  const variantIds = variants.map((variant) => variant.id);
  if (variantIds.length > 0) {
    await prisma.cartItem.deleteMany({
      where: { variantId: { in: variantIds } },
    });
    await prisma.variant.deleteMany({
      where: { id: { in: variantIds } },
    });
  }
  await prisma.product.delete({ where: { id: existing.id } });
}

/** Idempotently upsert apparel catalog products (live stock or coming-soon stock 0). */
export async function ensureApparelProducts(): Promise<void> {
  await purgeObsoleteApparelProducts();

  for (const item of APPAREL_CATALOG) {
    const existing = await prisma.product.findUnique({ where: { slug: item.slug } });
    const variants = item.colors.map((color) => ({
      color,
      sku: apparelSku(item.skuPrefix, color),
      // Live listings are buyable now; coming-soon and OOS colors stay at 0.
      stock: apparelVariantStock(item, color),
      priceCents: apparelPriceCentsForSelection(item, { color }),
    }));

    if (!existing) {
      await prisma.product.create({
        data: {
          slug: item.slug,
          name: item.name,
          description: item.description,
          priceCents: item.priceCents,
          currency: "usd",
          category: APPAREL_CATEGORY,
          subcategory: item.subcategory,
          images: getApparelImages(item),
          primaryColors: [...item.colors],
          secondaryColors: [],
          sizes: [...item.sizes],
          variants: {
            create: variants,
          },
        },
      });
      continue;
    }

    await prisma.product.update({
      where: { id: existing.id },
      data: {
        name: item.name,
        description: item.description,
        priceCents: item.priceCents,
        category: APPAREL_CATEGORY,
        subcategory: item.subcategory,
        images: getApparelImages(item),
        primaryColors: [...item.colors],
        secondaryColors: [],
        sizes: [...item.sizes],
      },
    });

    for (const variant of variants) {
      await prisma.variant.upsert({
        where: { sku: variant.sku },
        update: {
          stock: variant.stock,
          color: variant.color,
          priceCents: variant.priceCents,
        },
        create: {
          product: { connect: { id: existing.id } },
          color: variant.color,
          sku: variant.sku,
          stock: variant.stock,
          priceCents: variant.priceCents,
        },
      });
    }

    const keepSkus = variants.map((variant) => variant.sku);
    await prisma.variant.deleteMany({
      where: {
        productId: existing.id,
        sku: { notIn: keepSkus },
      },
    });
  }
}

/** Skip repeat catalog upserts within this TTL (hot path: /api/search). */
const ENSURE_TTL_MS = 5 * 60 * 1000;

let lastEnsureAt = 0;
let ensureInFlight: Promise<void> | null = null;

/**
 * Idempotently sync catalog products. Cached + deduped so listing pages
 * (All Footwear) are not blocked by heavy apparel upserts on every request.
 */
export async function ensureCatalogProducts(): Promise<void> {
  const now = Date.now();
  if (ensureInFlight) return ensureInFlight;
  if (now - lastEnsureAt < ENSURE_TTL_MS) return;

  ensureInFlight = (async () => {
    try {
      // Schema heal must not be swallowed — without these columns every product query 500s.
      await ensureProductCategoryColumns();
      // Isolate failures so apparel/stock errors cannot skip Trail Mix / filament sync.
      const results = await Promise.allSettled([
        ensureFootwearProducts(),
        ensureFootwearStock(),
        ensureGators(),
        removeLatticeInsoles(),
        removeMagikidShoes(),
        removeGunHolster(),
        removeRcCarStickers(),
        ensureFilament(),
        ensureStlFiles(),
        ensureTrailMix(),
        removeKeychain(),
        ensureCelticMistProducts(),
        ensureApparelProducts(),
      ]);
      for (const result of results) {
        if (result.status === "rejected") {
          console.error("ensureCatalogProducts task failed:", result.reason);
        }
      }
      // After footwear upserts, align every Bisque SKU to the shared remaining pool.
      try {
        await syncTanFootwearVariantStock();
      } catch (error) {
        console.error("syncTanFootwearVariantStock failed:", error);
      }
      // Advance TTL after an attempt — Collaborative also has ensureHealthCatalog.
      lastEnsureAt = Date.now();
    } catch (error) {
      console.error("ensureCatalogProducts failed:", error);
    } finally {
      ensureInFlight = null;
    }
  })();

  return ensureInFlight;
}

/** Footwear-only ensure — skips apparel/accessories for fast All Footwear loads. */
let footwearEnsureAt = 0;
let footwearEnsureInFlight: Promise<void> | null = null;
const FOOTWEAR_ENSURE_TTL_MS = 10 * 60 * 1000;

export async function ensureFootwearCatalog(): Promise<void> {
  const now = Date.now();
  if (footwearEnsureInFlight) return footwearEnsureInFlight;
  if (now - footwearEnsureAt < FOOTWEAR_ENSURE_TTL_MS) return;

  footwearEnsureInFlight = (async () => {
    try {
      await ensureProductCategoryColumns();
      // Delete RC Car Stickers (and other obsolete apparel leftovers) on every
      // footwear catalog refresh so they cannot leak into All Footwear.
      await removeRcCarStickers();
      await purgeObsoleteApparelProducts();
      await ensureFootwearProducts();
      await ensureFootwearStock();
      await ensureGators();
      await removeLatticeInsoles();
      await syncTanFootwearVariantStock();
      await removeMagikidShoes();
      footwearEnsureAt = Date.now();
    } catch (error) {
      console.error("ensureFootwearCatalog failed:", error);
    } finally {
      footwearEnsureInFlight = null;
    }
  })();

  return footwearEnsureInFlight;
}

/** Collaborative-only ensure — skips apparel/footwear for fast /health loads. */
let healthEnsureAt = 0;
let healthEnsureInFlight: Promise<void> | null = null;
const HEALTH_ENSURE_TTL_MS = 10 * 60 * 1000;

export async function ensureHealthCatalog(): Promise<void> {
  const now = Date.now();
  if (healthEnsureInFlight) return healthEnsureInFlight;
  if (now - healthEnsureAt < HEALTH_ENSURE_TTL_MS) return;

  healthEnsureInFlight = (async () => {
    try {
      await ensureProductCategoryColumns();
      await removeKeychain();
      await ensureTrailMix();
      await ensureCelticMistProducts();
      healthEnsureAt = Date.now();
    } catch (error) {
      console.error("ensureHealthCatalog failed:", error);
    } finally {
      healthEnsureInFlight = null;
    }
  })();

  return healthEnsureInFlight;
}

/** Engineering-only ensure — skips apparel/footwear for fast /accessories loads. */
let accessoriesEnsureAt = 0;
let accessoriesEnsureInFlight: Promise<void> | null = null;
const ACCESSORIES_ENSURE_TTL_MS = 10 * 60 * 1000;

export async function ensureAccessoriesCatalog(): Promise<void> {
  const now = Date.now();
  if (accessoriesEnsureInFlight) return accessoriesEnsureInFlight;
  if (now - accessoriesEnsureAt < ACCESSORIES_ENSURE_TTL_MS) return;

  accessoriesEnsureInFlight = (async () => {
    try {
      await ensureProductCategoryColumns();
      await removeGunHolster();
      await ensureFilament();
      await ensureStlFiles();
      accessoriesEnsureAt = Date.now();
    } catch (error) {
      console.error("ensureAccessoriesCatalog failed:", error);
    } finally {
      accessoriesEnsureInFlight = null;
    }
  })();

  return accessoriesEnsureInFlight;
}
