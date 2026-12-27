import type { Metadata } from "next";
import { redirect } from "next/navigation";
import ApparelHubContent from "./ApparelHubContent";
import { absoluteUrl } from "@/lib/seo";

/** ISR — apparel hub + rack stay available even if DB is cold. */
export const revalidate = 60;

const APPAREL_TITLE = "Voronyz — Apparel";
const APPAREL_DESCRIPTION =
  "Voronyz apparel — oversized tees, hoodies, and more. Shop shirts and sweaters at voronyz.com.";
const APPAREL_OG_IMAGE = "/images/showroom/apparel/tee-black.webp";

export const metadata: Metadata = {
  title: APPAREL_TITLE,
  description: APPAREL_DESCRIPTION,
  alternates: { canonical: "/apparel" },
  openGraph: {
    title: APPAREL_TITLE,
    description: APPAREL_DESCRIPTION,
    url: "/apparel",
    siteName: "Voronyz",
    type: "website",
    images: [
      {
        url: absoluteUrl(APPAREL_OG_IMAGE),
        alt: "Voronyz Heavyweight Tee — black",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: APPAREL_TITLE,
    description: APPAREL_DESCRIPTION,
    images: [absoluteUrl(APPAREL_OG_IMAGE)],
  },
};

type PageProps = {
  searchParams: Promise<{ type?: string }>;
};

export default async function ApparelPage({ searchParams }: PageProps) {
  const params = await searchParams;
  // Legacy bookmark: /apparel?type=accessories → Apparel hub (Accessories retired).
  if ((params.type || "").trim().toLowerCase() === "accessories") {
    redirect("/apparel");
  }
  return (
    <>
      {/* Dedicated Apparel collection hub — homepage keeps the browse rack. */}
      <ApparelHubContent />
    </>
  );
}
