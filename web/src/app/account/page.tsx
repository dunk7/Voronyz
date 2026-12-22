import type { Metadata } from "next";
import Link from "next/link";
import { brandTitle, brandDescription } from "@/lib/seo";

export const metadata: Metadata = {
  title: brandTitle("Account"),
  description: brandDescription(
    "Manage your Voronyz orders and shopping cart."
  ),
  robots: { index: false, follow: false },
};

/**
 * Public account surface — no orphaned /api/account calls.
 * Order lookup and cart cover what shoppers need today.
 */
export default function AccountPage() {
  return (
    <div className="bg-texture-white">
      <div className="container max-w-2xl space-y-6 py-12">
        <h1 className="text-2xl font-semibold text-neutral-900">Account</h1>
        <p className="text-sm leading-relaxed text-neutral-600">
          Looking for an order or your cart? We&apos;ve got you covered.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/cart"
            className="inline-flex rounded-full bg-black px-6 py-3 text-sm font-medium text-white hover:bg-neutral-800"
          >
            View cart
          </Link>
          <Link
            href="/contact"
            className="inline-flex rounded-full border border-black/10 bg-white px-6 py-3 text-sm font-medium text-neutral-900 hover:bg-neutral-50"
          >
            Contact support
          </Link>
        </div>
      </div>
    </div>
  );
}
