import type { Metadata } from "next";
import { redirect } from "next/navigation";
import ApparelHubContent from "./ApparelHubContent";
import ShowroomExperience from "@/components/showroom/ShowroomExperience";

/** ISR — apparel hub + rack stay available even if DB is cold. */
export const revalidate = 60;

export const metadata: Metadata = {
  title: "Voronyz — Apparel",
  description:
    "Voronyz apparel — oversized tees, hoodies, and more. Shop shirts and sweaters.",
  alternates: { canonical: "/apparel" },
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
      {/* Interactive rack only — no FOOTWEAR | APPAREL toggle. */}
      <ShowroomExperience sections="apparel" includeSeoHeading={false} />
      <ApparelHubContent />
    </>
  );
}
