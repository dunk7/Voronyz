import { PrismaClient } from "@prisma/client";
import {
  TRAIL_MIX_DESCRIPTION_SHORT,
  TRAIL_MIX_FLAVOR_IDS,
  TRAIL_MIX_IMAGES,
  TRAIL_MIX_NAME,
  TRAIL_MIX_PRICE_CENTS,
  TRAIL_MIX_SIZES,
  TRAIL_MIX_SLUG,
  TRAIL_MIX_VARIANTS,
} from "../src/lib/trailMix";
import {
  CELTIC_MIST_PRICE_2OZ_CENTS,
  CELTIC_MIST_PRODUCTS,
  CELTIC_MIST_SIZES,
  LEGACY_AINE_FERN_SLUG,
} from "../src/lib/celticMist";
import {
  FILAMENT_DESCRIPTION_SHORT,
  FILAMENT_IMAGES,
  FILAMENT_NAME,
  FILAMENT_PRICE_CENTS,
  FILAMENT_PRIMARY_COLORS,
  FILAMENT_SIZES,
  FILAMENT_SLUG,
  FILAMENT_VARIANTS,
} from "../src/lib/filament";
import {
  STL_FILES_DESCRIPTION_SHORT,
  STL_FILES_IMAGES,
  STL_FILES_NAME,
  STL_FILES_PRICE_CENTS,
  STL_FILES_PRIMARY_COLORS,
  STL_FILES_SIZES,
  STL_FILES_SLUG,
  STL_FILES_VARIANTS,
} from "../src/lib/stlFiles";
import { LATTICE_INSOLES_SLUG } from "../src/lib/latticeInsoles";
import {
  APOCALYPSE_BOOTS_DESCRIPTION,
  APOCALYPSE_BOOTS_PRICE_CENTS,
  APOCALYPSE_BOOTS_SHOWROOM_IMAGES,
  DRAGONFLY_DESCRIPTION,
  DRAGONFLY_PRICE_CENTS,
  LOAFERS_DESCRIPTION,
  LOAFERS_PRICE_CENTS,
  LOAFERS_SHOWROOM_IMAGES,
  LOAFERS_SLUG,
  RECOVERY_AIR_SLIDES_PRICE_CENTS,
  SLIP_ONS_DESCRIPTION,
  SLIP_ONS_PRICE_CENTS,
} from "../src/lib/footwear";
import {
  GATORS_DESCRIPTION_SHORT,
  GATORS_IMAGES,
  GATORS_NAME,
  GATORS_PRICE_CENTS,
  GATORS_PRIMARY_COLORS,
  GATORS_SIZES,
  GATORS_SLUG,
  GATORS_VARIANTS,
} from "../src/lib/gators";

const prisma = new PrismaClient();

async function main() {
  console.log('Starting seed script...');
  try {
    const existing = await prisma.product.findUnique({ where: { slug: "v3-slides" } });
    console.log('Existing product check:', existing ? 'Found' : 'Not found');
    if (!existing) {
      console.log('Creating new product...');
      const product = await prisma.product.create({
        data: {
          slug: "v3-slides",
          name: "Recovery Air Slides",
          description:
            "Soft lattice underfoot. Breathable upper. Dialed for everyday comfort, durability, and fit.",
          priceCents: RECOVERY_AIR_SLIDES_PRICE_CENTS,
          currency: "usd",
          images: [
            "/products/v3-slides/studio-hero.jpg",
            "/products/v3-slides/studio-side.jpg",
            "/products/v3-slides/studio-top.jpg",
            "/products/v3-slides/studio-front.jpg",
            "/products/v3-slides/studio-back.jpg",
            "/products/v3-slides/studio-sole.jpg",
            "/products/v3-slides/studio-detail-lattice.jpg",
            "/products/v3-slides/studio-pair.jpg",
            "/products/v3-slides/studio-rear-threequarter.jpg",
            "/products/v3-slides/studio-top-threequarter.jpg",
          ],
          primaryColors: ["black", "green", "white"],
          secondaryColors: [],
          sizes: ["5", "6", "7", "8", "9", "10", "11", "12"],
          variants: {
            create: [
              { color: "black", sku: "V3-BLK", stock: 999 },
              { color: "white", sku: "V3-WHT", stock: 999 },
              { color: "grey", sku: "V3-GRY", stock: 0 },
              { color: "green", sku: "V3-GRN", stock: 999 },
              { color: "pink", sku: "V3-PNK", stock: 0 },
              { color: "bisque", sku: "V3-TAN", stock: 0 },
            ],
          },
        },
        include: { variants: true },
      });
      console.log("Seeded product:", product.slug);
    } else {
      console.log('Updating existing product...');
      await prisma.product.update({
        where: { id: existing.id },
        data: {
          priceCents: RECOVERY_AIR_SLIDES_PRICE_CENTS,
          description:
            "Soft lattice underfoot. Breathable upper. Dialed for everyday comfort, durability, and fit.",
          images: [
            "/products/v3-slides/studio-hero.jpg",
            "/products/v3-slides/studio-side.jpg",
            "/products/v3-slides/studio-top.jpg",
            "/products/v3-slides/studio-front.jpg",
            "/products/v3-slides/studio-back.jpg",
            "/products/v3-slides/studio-sole.jpg",
            "/products/v3-slides/studio-detail-lattice.jpg",
            "/products/v3-slides/studio-pair.jpg",
            "/products/v3-slides/studio-rear-threequarter.jpg",
            "/products/v3-slides/studio-top-threequarter.jpg",
          ],
          primaryColors: ["black", "green", "white"],
          secondaryColors: [],
          sizes: ["5", "6", "7", "8", "9", "10", "11", "12"],
        },
      });
      console.log('Product arrays updated.');

      // Upsert variants — live Black / Alien Green / White; Pink & Tan stay hidden (0 stock).
      const primaryColors = ["black", "green", "white", "grey"];
      const stockMap = {
        black: 999,
        white: 999,
        grey: 0,
        green: 999,
        pink: 0,
        bisque: 0,
      };

      const skuMap: Record<string, string> = {
        black: "V3-BLK",
        white: "V3-WHT",
        grey: "V3-GRY",
        green: "V3-GRN",
        pink: "V3-PNK",
        bisque: "V3-TAN",
      };

      console.log('Starting variant upserts...');
      for (const color of primaryColors) {
        const sku = skuMap[color] || `V3-${color.toUpperCase().slice(0,3)}`;
        console.log(`Upserting variant for ${color} (SKU: ${sku})`);
        await prisma.variant.upsert({
          where: { sku },
          update: { stock: stockMap[color as keyof typeof stockMap] },
          create: {
            product: { connect: { id: existing.id } },
            color,
            sku,
            stock: stockMap[color as keyof typeof stockMap],
          },
        });
      }
      console.log("All variants updated.");
      console.log("Updated product and variants for: v3-slides");
    }
    // ── Dragonfly product ──
    const existingDf = await prisma.product.findUnique({ where: { slug: "dragonfly" } });
    console.log('Dragonfly product check:', existingDf ? 'Found' : 'Not found');
    if (!existingDf) {
      console.log('Creating Dragonfly product...');
      const dfProduct = await prisma.product.create({
        data: {
          slug: "dragonfly",
          name: "Dragonflies",
          description: DRAGONFLY_DESCRIPTION,
          priceCents: DRAGONFLY_PRICE_CENTS,
          currency: "usd",
          images: [
            "/products/dragonfly/InShot_20260212_153903491.jpg",
            "/products/dragonfly/InShot_20260212_153516456.jpg",
            "/products/dragonfly/InShot_20260212_154319265.jpg",
            "/products/dragonfly/InShot_20260212_154545771.jpg",
            "/products/dragonfly/InShot_20260212_154719489.jpg",
            "/products/dragonfly/InShot_20260212_154956597.jpg",
            "/products/dragonfly/InShot_20260212_155434004.jpg",
            "/products/dragonfly/InShot_20260212_155809942.jpg",
            "/products/dragonfly/InShot_20260212_160512335.jpg",
          ],
          primaryColors: ["black", "green", "white"],
          secondaryColors: ["black", "white", "grey", "red", "#007FFF", "green", "blue", "maroon", "pink", "purple", "orange", "yellow", "navy", "teal"],
          sizes: ["5", "6", "7", "8", "9", "10", "11", "12"],
          variants: {
            create: [
              { color: "black", sku: "DF-BLK", stock: 999, priceCents: DRAGONFLY_PRICE_CENTS },
              { color: "white", sku: "DF-WHT", stock: 999, priceCents: DRAGONFLY_PRICE_CENTS },
        { color: "green", sku: "DF-GRN", stock: 999, priceCents: DRAGONFLY_PRICE_CENTS },
              { color: "red", sku: "DF-RED", stock: 0, priceCents: DRAGONFLY_PRICE_CENTS },
              { color: "#007FFF", sku: "DF-AZR", stock: 0, priceCents: DRAGONFLY_PRICE_CENTS },
              { color: "pink", sku: "DF-PNK", stock: 0, priceCents: DRAGONFLY_PRICE_CENTS },
              { color: "bisque", sku: "DF-TAN", stock: 0, priceCents: DRAGONFLY_PRICE_CENTS },
            ],
          },
        },
        include: { variants: true },
      });
      console.log("Seeded product:", dfProduct.slug);
    } else {
      console.log('Updating existing Dragonfly product...');
      await prisma.product.update({
        where: { id: existingDf.id },
        data: {
          name: "Dragonflies",
          description: DRAGONFLY_DESCRIPTION,
          priceCents: DRAGONFLY_PRICE_CENTS,
          images: [
            "/products/dragonfly/InShot_20260212_153903491.jpg",
            "/products/dragonfly/InShot_20260212_153516456.jpg",
            "/products/dragonfly/InShot_20260212_154319265.jpg",
            "/products/dragonfly/InShot_20260212_154545771.jpg",
            "/products/dragonfly/InShot_20260212_154719489.jpg",
            "/products/dragonfly/InShot_20260212_154956597.jpg",
            "/products/dragonfly/InShot_20260212_155434004.jpg",
            "/products/dragonfly/InShot_20260212_155809942.jpg",
            "/products/dragonfly/InShot_20260212_160512335.jpg",
          ],
          primaryColors: ["black", "white", "green"],
          secondaryColors: ["black", "white", "grey", "red", "#007FFF", "green", "blue", "maroon", "pink", "purple", "orange", "yellow", "navy", "teal"],
          sizes: ["5", "6", "7", "8", "9", "10", "11", "12"],
        },
      });

      // Upsert Dragonfly variants — black/pink unlimited; tan shared pool
      const dfVariants = [
        { color: "black", sku: "DF-BLK", stock: 999, priceCents: DRAGONFLY_PRICE_CENTS },
        { color: "white", sku: "DF-WHT", stock: 999, priceCents: DRAGONFLY_PRICE_CENTS },
        { color: "green", sku: "DF-GRN", stock: 999, priceCents: DRAGONFLY_PRICE_CENTS },
        { color: "red", sku: "DF-RED", stock: 0, priceCents: DRAGONFLY_PRICE_CENTS },
        { color: "#007FFF", sku: "DF-AZR", stock: 0, priceCents: DRAGONFLY_PRICE_CENTS },
        { color: "pink", sku: "DF-PNK", stock: 0, priceCents: DRAGONFLY_PRICE_CENTS },
        { color: "bisque", sku: "DF-TAN", stock: 0, priceCents: DRAGONFLY_PRICE_CENTS },
      ];
      for (const v of dfVariants) {
        await prisma.variant.upsert({
          where: { sku: v.sku },
          update: { stock: v.stock, priceCents: v.priceCents },
          create: {
            product: { connect: { id: existingDf.id } },
            color: v.color,
            sku: v.sku,
            stock: v.stock,
            priceCents: v.priceCents,
          },
        });
      }
      console.log("Updated Dragonfly product and variants.");
    }

    // ── Sport Clogs (slug stays slip-ons) ──
    /* Former 2nd image rotated to end; others shift forward (thumbnail unchanged). */
    const slipOnImages = [
      "/products/slip-ons/InShot_20260405_203151152.jpg",
      "/products/slip-ons/InShot_20260405_203425292.jpg",
      "/products/slip-ons/InShot_20260405_203601045.jpg",
      "/products/slip-ons/InShot_20260405_203736918.jpg",
      "/products/slip-ons/InShot_20260405_203930832.jpg",
      "/products/slip-ons/InShot_20260405_204113872.jpg",
      "/products/slip-ons/InShot_20260405_204333303.jpg",
      "/products/slip-ons/InShot_20260405_202911983.jpg",
    ];
    const existingSo = await prisma.product.findUnique({ where: { slug: "slip-ons" } });
    console.log("Sport Clogs product check:", existingSo ? "Found" : "Not found");
    if (!existingSo) {
      const soProduct = await prisma.product.create({
        data: {
          slug: "slip-ons",
          name: "Sport Clogs",
          description: SLIP_ONS_DESCRIPTION,
          priceCents: SLIP_ONS_PRICE_CENTS,
          currency: "usd",
          images: slipOnImages,
          primaryColors: ["black", "white", "green"],
          secondaryColors: [],
          sizes: ["5", "6", "7", "8", "9", "10", "11", "12"],
          variants: {
            create: [
              { color: "black", sku: "SO-BLK", stock: 999 },
              { color: "grey", sku: "SO-GRY", stock: 0 },
              { color: "white", sku: "SO-WHT", stock: 999 },
        { color: "green", sku: "SO-GRN", stock: 999 },
              { color: "orange", sku: "SO-ORG", stock: 0 },
              { color: "pink", sku: "SO-PNK", stock: 0 },
              { color: "bisque", sku: "SO-TAN", stock: 0 },
            ],
          },
        },
        include: { variants: true },
      });
      console.log("Seeded product:", soProduct.slug);
    } else {
      console.log("Updating existing Sport Clogs product...");
      await prisma.product.update({
        where: { id: existingSo.id },
        data: {
          name: "Sport Clogs",
          description: SLIP_ONS_DESCRIPTION,
          priceCents: SLIP_ONS_PRICE_CENTS,
          images: slipOnImages,
          primaryColors: ["black", "white", "green"],
          secondaryColors: [],
          sizes: ["5", "6", "7", "8", "9", "10", "11", "12"],
        },
      });
      const soVariants = [
        { color: "black", sku: "SO-BLK", stock: 999 },
        { color: "grey", sku: "SO-GRY", stock: 0 },
        { color: "white", sku: "SO-WHT", stock: 999 },
        { color: "green", sku: "SO-GRN", stock: 999 },
        { color: "orange", sku: "SO-ORG", stock: 0 },
        { color: "pink", sku: "SO-PNK", stock: 0 },
        { color: "bisque", sku: "SO-TAN", stock: 0 },
      ];
      for (const v of soVariants) {
        await prisma.variant.upsert({
          where: { sku: v.sku },
          update: { stock: v.stock },
          create: {
            product: { connect: { id: existingSo.id } },
            color: v.color,
            sku: v.sku,
            stock: v.stock,
          },
        });
      }
      console.log("Updated Sport Clogs product and variants.");
    }

    // ── Loafers (Bringing Comfort to the Office — same tier as Sport Clogs) ──
    const loafersImages = [...LOAFERS_SHOWROOM_IMAGES];
    const loafersVariants = [
      { color: "black", sku: "LF-BLK", stock: 999 },
      { color: "grey", sku: "LF-GRY", stock: 0 },
      { color: "white", sku: "LF-WHT", stock: 999 },
      { color: "orange", sku: "LF-ORG", stock: 0 },
      { color: "green", sku: "LF-GRN", stock: 999 },
      { color: "pink", sku: "LF-PNK", stock: 0 },
      { color: "bisque", sku: "LF-TAN", stock: 0 },
    ];
    const existingLoafers = await prisma.product.findUnique({
      where: { slug: LOAFERS_SLUG },
    });
    console.log(
      "Loafers product check:",
      existingLoafers ? "Found" : "Not found",
    );
    if (!existingLoafers) {
      const loafersProduct = await prisma.product.create({
        data: {
          slug: LOAFERS_SLUG,
          name: "Loafers",
          description: LOAFERS_DESCRIPTION,
          priceCents: LOAFERS_PRICE_CENTS,
          currency: "usd",
          category: "footwear",
          images: loafersImages,
          primaryColors: ["black", "green", "white"],
          secondaryColors: [],
          sizes: ["5", "6", "7", "8", "9", "10", "11", "12"],
          variants: {
            create: loafersVariants.map((v) => ({ ...v })),
          },
        },
        include: { variants: true },
      });
      console.log("Seeded product:", loafersProduct.slug);
    } else {
      console.log("Updating existing Loafers product...");
      await prisma.product.update({
        where: { id: existingLoafers.id },
        data: {
          name: "Loafers",
          description: LOAFERS_DESCRIPTION,
          priceCents: LOAFERS_PRICE_CENTS,
          category: "footwear",
          images: loafersImages,
          primaryColors: ["black", "green", "white"],
          secondaryColors: [],
          sizes: ["5", "6", "7", "8", "9", "10", "11", "12"],
        },
      });
      for (const v of loafersVariants) {
        await prisma.variant.upsert({
          where: { sku: v.sku },
          update: { stock: v.stock, color: v.color },
          create: {
            product: { connect: { id: existingLoafers.id } },
            color: v.color,
            sku: v.sku,
            stock: v.stock,
          },
        });
      }
      const keepLoaferSkus = loafersVariants.map((v) => v.sku);
      await prisma.variant.deleteMany({
        where: {
          productId: existingLoafers.id,
          sku: { notIn: [...keepLoaferSkus] },
        },
      });
      console.log("Updated Loafers product and variants.");
    }

    // ── Apocalypse Boots (in stock at $85) ──
    const apocalypseImages = [...APOCALYPSE_BOOTS_SHOWROOM_IMAGES];
    const apocalypseVariants = [
      { color: "black", sku: "AB-BLK", stock: 999, priceCents: APOCALYPSE_BOOTS_PRICE_CENTS },
      { color: "white", sku: "AB-WHT", stock: 999, priceCents: APOCALYPSE_BOOTS_PRICE_CENTS },
      { color: "green", sku: "AB-GRN", stock: 999, priceCents: APOCALYPSE_BOOTS_PRICE_CENTS },
    ];
    const existingBoots = await prisma.product.findUnique({
      where: { slug: "apocalypse-boots" },
    });
    console.log(
      "Apocalypse Boots product check:",
      existingBoots ? "Found" : "Not found",
    );
    if (!existingBoots) {
      const bootsProduct = await prisma.product.create({
        data: {
          slug: "apocalypse-boots",
          name: "Apocalypse Boots",
          description: APOCALYPSE_BOOTS_DESCRIPTION,
          priceCents: APOCALYPSE_BOOTS_PRICE_CENTS,
          currency: "usd",
          category: "footwear",
          images: apocalypseImages,
          primaryColors: ["black", "green", "white"],
          secondaryColors: [],
          sizes: ["5", "6", "7", "8", "9", "10", "11", "12"],
          variants: {
            create: apocalypseVariants.map((v) => ({ ...v })),
          },
        },
        include: { variants: true },
      });
      console.log("Seeded product:", bootsProduct.slug);
    } else {
      console.log("Updating existing Apocalypse Boots product...");
      await prisma.product.update({
        where: { id: existingBoots.id },
        data: {
          name: "Apocalypse Boots",
          description: APOCALYPSE_BOOTS_DESCRIPTION,
          priceCents: APOCALYPSE_BOOTS_PRICE_CENTS,
          category: "footwear",
          images: apocalypseImages,
          primaryColors: ["black", "green", "white"],
          secondaryColors: [],
          sizes: ["5", "6", "7", "8", "9", "10", "11", "12"],
        },
      });
      for (const v of apocalypseVariants) {
        await prisma.variant.upsert({
          where: { sku: v.sku },
          update: { stock: v.stock, color: v.color, priceCents: v.priceCents },
          create: {
            product: { connect: { id: existingBoots.id } },
            color: v.color,
            sku: v.sku,
            stock: v.stock,
            priceCents: v.priceCents,
          },
        });
      }
      const keepBootSkus = apocalypseVariants.map((v) => v.sku);
      await prisma.variant.deleteMany({
        where: {
          productId: existingBoots.id,
          sku: { notIn: [...keepBootSkus] },
        },
      });
      console.log("Updated Apocalypse Boots product and variants.");
    }

    // ── Remove retired Magikid Shoes listing ──
    const existingMk = await prisma.product.findUnique({ where: { slug: "magikid-shoes" } });
    if (existingMk) {
      const mkVariants = await prisma.variant.findMany({
        where: { productId: existingMk.id },
        select: { id: true },
      });
      const mkVariantIds = mkVariants.map((v) => v.id);
      if (mkVariantIds.length > 0) {
        await prisma.cartItem.deleteMany({ where: { variantId: { in: mkVariantIds } } });
        await prisma.variant.deleteMany({ where: { id: { in: mkVariantIds } } });
      }
      await prisma.product.delete({ where: { id: existingMk.id } });
      console.log("Removed Magikid Shoes product.");
    } else {
      console.log("Magikid Shoes product check: Not found (already removed)");
    }

    // ── Remove retired Glock 43x Holster listing ──
    const existingGh = await prisma.product.findUnique({ where: { slug: "gun-holster" } });
    if (existingGh) {
      const ghVariants = await prisma.variant.findMany({
        where: { productId: existingGh.id },
        select: { id: true },
      });
      const ghVariantIds = ghVariants.map((v) => v.id);
      if (ghVariantIds.length > 0) {
        await prisma.cartItem.deleteMany({ where: { variantId: { in: ghVariantIds } } });
        await prisma.variant.deleteMany({ where: { id: { in: ghVariantIds } } });
      }
      await prisma.product.delete({ where: { id: existingGh.id } });
      console.log("Removed Glock 43x Holster product.");
    } else {
      console.log("Glock 43x Holster product check: Not found (already removed)");
    }

    // ── TPU-90A Filament (Voronyz Engineering — not footwear) ──
    const existingFilament = await prisma.product.findUnique({ where: { slug: FILAMENT_SLUG } });
    console.log("TPU-90A Filament product check:", existingFilament ? "Found" : "Not found");
    if (!existingFilament) {
      const filamentProduct = await prisma.product.create({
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
        include: { variants: true },
      });
      console.log("Seeded product:", filamentProduct.slug);
    } else {
      console.log("Updating existing TPU-90A Filament product...");
      await prisma.product.update({
        where: { id: existingFilament.id },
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
            product: { connect: { id: existingFilament.id } },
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
          productId: existingFilament.id,
          sku: { notIn: [...keepSkus] },
        },
      });
      console.log("Updated TPU-90A Filament product and variants.");
    }

    const existingStl = await prisma.product.findUnique({ where: { slug: STL_FILES_SLUG } });
    if (!existingStl) {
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
          variants: { create: STL_FILES_VARIANTS.map((v) => ({ ...v })) },
        },
      });
      console.log("Seeded product:", STL_FILES_SLUG);
    } else {
      await prisma.product.update({
        where: { id: existingStl.id },
        data: {
          name: STL_FILES_NAME,
          description: STL_FILES_DESCRIPTION_SHORT,
          priceCents: STL_FILES_PRICE_CENTS,
          images: [...STL_FILES_IMAGES],
          primaryColors: [...STL_FILES_PRIMARY_COLORS],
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
            product: { connect: { id: existingStl.id } },
            color: v.color,
            sku: v.sku,
            stock: v.stock,
            priceCents: v.priceCents,
          },
        });
      }
      const keepStlSkus = STL_FILES_VARIANTS.map((v) => v.sku);
      await prisma.variant.deleteMany({
        where: {
          productId: existingStl.id,
          sku: { notIn: [...keepStlSkus] },
        },
      });
      await prisma.variant.deleteMany({
        where: {
          productId: existingStl.id,
          OR: [
            { sku: "STL-GATORS" },
            { sku: "STL-gators" },
            { color: "gators" },
          ],
        },
      });
    }

    // ── Lattice Insoles retired — remove if still present ──
    const existingInsoles = await prisma.product.findUnique({
      where: { slug: LATTICE_INSOLES_SLUG },
      select: { id: true },
    });
    if (existingInsoles) {
      const variants = await prisma.variant.findMany({
        where: { productId: existingInsoles.id },
        select: { id: true },
      });
      const variantIds = variants.map((v) => v.id);
      if (variantIds.length > 0) {
        await prisma.cartItem.deleteMany({ where: { variantId: { in: variantIds } } });
        await prisma.variant.deleteMany({ where: { id: { in: variantIds } } });
      }
      await prisma.product.delete({ where: { id: existingInsoles.id } });
      console.log("Removed retired Lattice Insoles product");
    }


    // ── Antioxidant Trail Mix (Voronyz Health — not footwear) ──
    const existingTrail = await prisma.product.findUnique({ where: { slug: TRAIL_MIX_SLUG } });
    console.log("Antioxidant Trail Mix product check:", existingTrail ? "Found" : "Not found");
    if (!existingTrail) {
      const trailProduct = await prisma.product.create({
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
        include: { variants: true },
      });
      console.log("Seeded product:", trailProduct.slug);
    } else {
      console.log("Updating existing Antioxidant Trail Mix product...");
      await prisma.product.update({
        where: { id: existingTrail.id },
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
            product: { connect: { id: existingTrail.id } },
            color: v.color,
            sku: v.sku,
            stock: v.stock,
          },
        });
      }
      const keepTrailSkus = TRAIL_MIX_VARIANTS.map((v) => v.sku);
      await prisma.variant.deleteMany({
        where: {
          productId: existingTrail.id,
          sku: { notIn: [...keepTrailSkus] },
        },
      });
      console.log("Updated Antioxidant Trail Mix product and variants.");
    }

    // ── Remove retired Collaborative Keychain listing ──
    const retiredKeychains = await prisma.product.findMany({
      where: { slug: { in: ["keychain", "violette-ponybead-animals"] } },
      select: { id: true },
    });
    if (retiredKeychains.length > 0) {
      const keychainIds = retiredKeychains.map((p) => p.id);
      const keychainVariants = await prisma.variant.findMany({
        where: { productId: { in: keychainIds } },
        select: { id: true },
      });
      const keychainVariantIds = keychainVariants.map((v) => v.id);
      if (keychainVariantIds.length > 0) {
        await prisma.cartItem.deleteMany({ where: { variantId: { in: keychainVariantIds } } });
        await prisma.variant.deleteMany({ where: { id: { in: keychainVariantIds } } });
      }
      await prisma.product.deleteMany({ where: { id: { in: keychainIds } } });
      console.log("Removed Keychain product.");
    } else {
      console.log("Keychain product check: Not found (already removed)");
    }

    // ── Celtic Mist freshening sprays (Collaborative partner brand) ──
    const legacyMist = await prisma.product.findUnique({
      where: { slug: LEGACY_AINE_FERN_SLUG },
      include: { variants: { select: { id: true } } },
    });
    if (legacyMist) {
      const legacyVariantIds = legacyMist.variants.map((v) => v.id);
      if (legacyVariantIds.length > 0) {
        await prisma.cartItem.deleteMany({ where: { variantId: { in: legacyVariantIds } } });
        await prisma.variant.deleteMany({ where: { id: { in: legacyVariantIds } } });
      }
      await prisma.product.delete({ where: { id: legacyMist.id } });
      console.log("Removed legacy Áine & Fern mist product.");
    }

    for (const mist of CELTIC_MIST_PRODUCTS) {
      const existingMist = await prisma.product.findUnique({ where: { slug: mist.slug } });
      console.log(`${mist.name} product check:`, existingMist ? "Found" : "Not found");
      if (!existingMist) {
        const mistProduct = await prisma.product.create({
          data: {
            slug: mist.slug,
            name: mist.name,
            description: mist.descriptionShort,
            priceCents: CELTIC_MIST_PRICE_2OZ_CENTS,
            currency: "usd",
            images: [...mist.images],
            primaryColors: [...mist.primaryColors],
            secondaryColors: [],
            sizes: [...CELTIC_MIST_SIZES],
            variants: {
              create: mist.variants.map((v) => ({ ...v })),
            },
          },
          include: { variants: true },
        });
        console.log("Seeded product:", mistProduct.slug);
      } else {
        console.log(`Updating existing ${mist.name}...`);
        await prisma.product.update({
          where: { id: existingMist.id },
          data: {
            name: mist.name,
            description: mist.descriptionShort,
            priceCents: CELTIC_MIST_PRICE_2OZ_CENTS,
            images: [...mist.images],
            primaryColors: [...mist.primaryColors],
            secondaryColors: [],
            sizes: [...CELTIC_MIST_SIZES],
          },
        });
        for (const v of mist.variants) {
          await prisma.variant.upsert({
            where: { sku: v.sku },
            update: { stock: v.stock, color: v.color },
            create: {
              product: { connect: { id: existingMist.id } },
              color: v.color,
              sku: v.sku,
              stock: v.stock,
            },
          });
        }
        const keepMistSkus = mist.variants.map((v) => v.sku);
        await prisma.variant.deleteMany({
          where: {
            productId: existingMist.id,
            sku: { notIn: [...keepMistSkus] },
          },
        });
        console.log(`Updated ${mist.name} product and variants.`);
      }
    }

    // ── The Gators (comfort clog footwear) ──
    const existingGators = await prisma.product.findUnique({ where: { slug: GATORS_SLUG } });
    console.log("The Gators product check:", existingGators ? "Found" : "Not found");
    if (!existingGators) {
      const gatorsProduct = await prisma.product.create({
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
        include: { variants: true },
      });
      console.log("Seeded product:", gatorsProduct.slug);
    } else {
      console.log("Updating existing The Gators product...");
      await prisma.product.update({
        where: { id: existingGators.id },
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
            product: { connect: { id: existingGators.id } },
            color: v.color,
            sku: v.sku,
            stock: v.stock,
          },
        });
      }
      const keepGatorSkus = GATORS_VARIANTS.map((v) => v.sku);
      await prisma.variant.deleteMany({
        where: {
          productId: existingGators.id,
          sku: { notIn: [...keepGatorSkus] },
        },
      });
      console.log("Updated The Gators product and variants.");
    }

    console.log('Seed script completed successfully.');
  } catch (e) {
    console.error('Seed error:', e);
    process.exit(1);
  }
}

main()
  .catch((e) => {
    console.error('Main catch:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    console.log('Prisma disconnected.');
  });


