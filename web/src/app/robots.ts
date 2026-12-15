import type { MetadataRoute } from "next";
import { absoluteUrl, siteOrigin } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  const origin = siteOrigin();
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/orders",
          "/orders/",
          "/api/",
          "/message",
          "/message/",
          "/cart",
          "/checkout",
          "/account",
        ],
      },
    ],
    sitemap: absoluteUrl("/sitemap.xml"),
    host: origin.replace(/^https?:\/\//, ""),
  };
}
