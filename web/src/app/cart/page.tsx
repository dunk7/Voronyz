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
    <div className="studio-white-page min-h-[60vh] bg-[#FFFFFF]">
      <div className="container min-h-[60vh] py-12">
        <h1 className="text-2xl font-bold mb-6 text-[#111111]">Your Cart</h1>
        <CartClient />
      </div>
    </div>
  );
}


