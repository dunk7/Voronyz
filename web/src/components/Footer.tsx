"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function Footer() {
  const pathname = usePathname();
  if (pathname?.startsWith("/orders") || pathname?.startsWith("/message")) {
    return null;
  }

  // Homepage stays solid black; shop/product pages keep the hex copyright strip.
  const isHome = pathname === "/";
  const copyrightClass = isHome
    ? "border-t border-black/5 py-4 text-center text-xs text-neutral-500 bg-black"
    : "border-t border-black/5 py-4 text-center text-xs text-neutral-500 bg-texture-white";

  return (
    <footer className={`border-t border-black/5 ${isHome ? "bg-black" : "bg-white"}`}>
      <div className="container py-10 grid gap-8 md:grid-cols-4 text-sm text-neutral-600">
        <div className="space-y-3">
          <div className="font-logo text-black font-semibold">Voronyz</div>
          <p>Nothing compares to Voronyz—built for unmatched comfort, durability, and fit.</p>
        </div>
        <div className="grid gap-2">
          <div className="text-neutral-900 font-medium">Shop</div>
          <Link className="hover:text-black" href="/products">All Footwear</Link>
          <Link className="hover:text-black" href="/apparel">Apparel</Link>
          <Link className="hover:text-black" href="/quiz">Take the Quiz</Link>
        </div>
        <div className="grid gap-2">
          <div className="text-neutral-900 font-medium">Company</div>
          <Link className="hover:text-black" href="/about">About</Link>
          <Link className="hover:text-black" href="/sustainability">Sustainability</Link>
          <Link className="hover:text-black" href="/gallery">Gallery</Link>
          <Link className="hover:text-black" href="/reviews">Reviews</Link>
          <Link className="hover:text-black" href="/careers">Careers</Link>
          <Link className="hover:text-black" href="/affiliates">Affiliates</Link>
          <Link className="hover:text-black" href="/contact">Contact</Link>
        </div>
        <div className="grid gap-2">
          <div className="text-neutral-900 font-medium">Follow</div>
          <a className="hover:text-black" href="https://instagram.com/voronyz" target="_blank" rel="noopener noreferrer">Instagram</a>
          <a className="hover:text-black" href="https://x.com/voronyz" target="_blank" rel="noopener noreferrer">X</a>
          <a className="hover:text-black" href="https://www.tiktok.com/@voronyz" target="_blank" rel="noopener noreferrer">TikTok</a>
          <div className="pt-3 text-neutral-900 font-medium">Legal</div>
          <Link className="hover:text-black" href="/terms">Terms</Link>
          <Link className="hover:text-black" href="/privacy">Privacy</Link>
        </div>
      </div>
      <div className={copyrightClass}>© {new Date().getFullYear()} Voronyz. All rights reserved.</div>
    </footer>
  );
}


