import { buildGoogleMerchantFeedXml } from "@/lib/googleMerchantFeed";

export const dynamic = "force-dynamic";
export const revalidate = 3600;

/** Alias for Google Merchant Center — same RSS 2.0 feed as `/feed/google.xml`. */
export function GET() {
  const xml = buildGoogleMerchantFeedXml();
  return new Response(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
