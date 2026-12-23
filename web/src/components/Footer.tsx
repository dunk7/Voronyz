"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function Footer() {
  const pathname = usePathname();
  if (pathname?.startsWith("/orders") || pathname?.startsWith("/message")) {
    return null;
  }

  // Homepage stays solid black with light ink; shop pages keep white + hex strip.
  const isHome = pathname === "/";
  // Footwear PDPs hide the sticky ATC when this footer enters view; keep a
  // modest mobile pad so copyright + links stay clear if the bar briefly shows.
  const isProductPdp = Boolean(pathname?.match(/^\/products\/[^/]+\/?$/));
  const copyrightClass = isHome
    ? "border-t border-white/10 py-4 text-center text-xs font-medium text-white/55 bg-black"
    : "border-t border-black/5 py-4 text-center text-xs font-medium text-neutral-500 bg-texture-white";
  const sectionLabel = isHome
    ? "text-white font-semibold"
    : "text-neutral-900 font-semibold";
  const linkClass = isHome
    ? "hover:text-white text-white/70 font-medium"
    : "hover:text-black font-medium";
  const bodyClass = isHome
    ? "text-sm font-medium text-white/70"
    : "text-sm font-medium text-neutral-600";

  return (
    <footer
      className={`border-t ${isHome ? "border-white/10 bg-black" : "border-black/5 bg-white"}${
        isProductPdp
          ? " max-md:pb-[max(1.25rem,env(safe-area-inset-bottom,0px))]"
          : ""
      }`}
    >
      <div className={`container py-10 grid gap-8 md:grid-cols-4 ${bodyClass}`}>
        <div className="space-y-3">
          <div className={`font-bold tracking-[0.2em] ${isHome ? "text-white" : "text-black"}`}>
            Voronyz
          </div>
          <p>Built for unmatched comfort, durability, and fit.</p>
        </div>
        <div className="grid gap-2">
          <div className={sectionLabel}>Shop</div>
          <Link className={linkClass} href="/products">All Footwear</Link>
          <Link className={linkClass} href="/apparel">Apparel</Link>
          <Link className={linkClass} href="/blueprints">Blueprints</Link>
          <Link className={linkClass} href="/quiz">Take the Quiz</Link>
        </div>
        <div className="grid gap-2">
          <div className={sectionLabel}>Company</div>
          <Link className={linkClass} href="/about">About</Link>
          <Link className={linkClass} href="/sustainability">Sustainability</Link>
          <Link className={linkClass} href="/gallery">Gallery</Link>
          <Link className={linkClass} href="/reviews">Reviews</Link>
          <Link className={linkClass} href="/careers">Careers</Link>
          <Link className={linkClass} href="/affiliates">Affiliates</Link>
          <Link className={linkClass} href="/contact">Contact</Link>
        </div>
        <div className="grid gap-2">
          <div className={sectionLabel}>Follow</div>
          <a className={linkClass} href="https://instagram.com/voronyz" target="_blank" rel="noopener noreferrer">Instagram</a>
          <a className={linkClass} href="https://x.com/voronyz" target="_blank" rel="noopener noreferrer">X</a>
          <a className={linkClass} href="https://www.tiktok.com/@voronyz" target="_blank" rel="noopener noreferrer">TikTok</a>
          <div className={`pt-3 ${sectionLabel}`}>Legal</div>
          <Link className={linkClass} href="/terms">Terms</Link>
          <Link className={linkClass} href="/privacy">Privacy</Link>
        </div>
      </div>
      <div className={copyrightClass}>© {new Date().getFullYear()} Voronyz. All rights reserved.</div>
    </footer>
  );
}


