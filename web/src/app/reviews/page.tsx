import type { Metadata } from "next";
import CustomerReviewsSection from "@/components/reviews/CustomerReviewsSection";
import ReviewsAdminPanel from "@/components/reviews/ReviewsAdminPanel";

export const metadata: Metadata = {
  title: "Voronyz — Reviews",
  description:
    "Customer reviews of Voronyz 3D-printed footwear, apparel, and studio-made lattice shoes.",
  alternates: { canonical: "/reviews" },
};

export const dynamic = "force-dynamic";

export default function ReviewsPage() {
  return (
    <div className="bg-texture-white min-h-[80vh]">
      <div className="container py-10 lg:py-14">
        <div className="mb-8 lg:mb-10">
          <h1 className="text-3xl font-semibold tracking-tight text-neutral-900">
            Reviews
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-neutral-500">
            Real feedback from people wearing Voronyz — lattice footwear,
            apparel, and studio-made pieces.
          </p>
          <div className="mt-6 h-px bg-neutral-200" />
        </div>

        <CustomerReviewsSection tone="light" />
        <ReviewsAdminPanel />
      </div>
    </div>
  );
}
