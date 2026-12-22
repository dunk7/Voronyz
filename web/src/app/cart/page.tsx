import type { Metadata } from "next";
import CartClient from "@/components/cart/CartClient";

export const metadata: Metadata = {
  title: "Your Cart | Voronyz",
  description: "Review your Voronyz cart and check out securely.",
  alternates: { canonical: "/cart" },
  robots: { index: false, follow: false },
};

export default function CartPage() {
  return (
    <div className="bg-texture-white">
      <div className="container py-12">
        <h1 className="text-2xl font-semibold mb-6 text-neutral-900">Your Cart</h1>
        <CartClient />
      </div>
    </div>
  );
}


