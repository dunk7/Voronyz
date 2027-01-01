import type { MetadataRoute } from "next";
import { APPAREL_SLUGS } from "@/lib/apparel";
import { FOOTWEAR_SLUGS } from "@/lib/footwear";
import { ACCESSORY_SLUGS, HEALTH_SLUGS } from "@/lib/productCategories";
import { absoluteUrl } from "@/lib/seo";

const STATIC_PATHS: Array<{
  path: string;
  changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
  priority: number;
}> = [
  { path: "/", changeFrequency: "daily", priority: 1 },
  { path: "/products", changeFrequency: "daily", priority: 0.95 },
  { path: "/apparel", changeFrequency: "weekly", priority: 0.85 },
  { path: "/accessories", changeFrequency: "weekly", priority: 0.7 },
  { path: "/health", changeFrequency: "weekly", priority: 0.65 },
  { path: "/about", changeFrequency: "monthly", priority: 0.7 },
  { path: "/sustainability", changeFrequency: "monthly", priority: 0.7 },
  { path: "/gallery", changeFrequency: "weekly", priority: 0.6 },
  { path: "/reviews", changeFrequency: "weekly", priority: 0.55 },
  { path: "/apparel/shirts", changeFrequency: "weekly", priority: 0.7 },
  { path: "/apparel/sweaters", changeFrequency: "weekly", priority: 0.7 },
  { path: "/contact", changeFrequency: "monthly", priority: 0.5 },
  { path: "/size-guide", changeFrequency: "monthly", priority: 0.55 },
  { path: "/careers", changeFrequency: "monthly", priority: 0.4 },
  { path: "/quiz", changeFrequency: "monthly", priority: 0.5 },
  { path: "/affiliates", changeFrequency: "monthly", priority: 0.4 },
  { path: "/privacy", changeFrequency: "yearly", priority: 0.2 },
  { path: "/terms", changeFrequency: "yearly", priority: 0.2 },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const productSlugs = [
    ...FOOTWEAR_SLUGS,
    ...APPAREL_SLUGS,
    ...ACCESSORY_SLUGS,
    ...HEALTH_SLUGS,
  ];
  const uniqueProductSlugs = [...new Set(productSlugs.map((s) => s.trim().toLowerCase()))];

  const staticEntries: MetadataRoute.Sitemap = STATIC_PATHS.map((entry) => ({
    url: absoluteUrl(entry.path),
    lastModified: now,
    changeFrequency: entry.changeFrequency,
    priority: entry.priority,
  }));

  const productEntries: MetadataRoute.Sitemap = uniqueProductSlugs.map((slug) => ({
    url: absoluteUrl(`/products/${slug}`),
    lastModified: now,
    changeFrequency: "weekly",
    priority: slug === "v3-slides" ? 0.95 : 0.8,
  }));

  return [...staticEntries, ...productEntries];
}
