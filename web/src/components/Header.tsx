"use client";
import Link from "next/link";
import Image from "next/image";
import { useCallback, useEffect, useState, useRef } from "react";
import { Button } from "@/components/ui/Button";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { getProductThumbnail } from "@/lib/productImages";
import { apparelCoverObjectPositionClass } from "@/lib/apparel";
import { isAccessorySlug, isApparelSlug } from "@/lib/productCategories";
import LogoLoader, { LogoMark } from "@/components/ui/LogoLoader";
import WinterPairPopup, {
  shouldShowWinterPromoBanner,
} from "@/components/season/WinterPairPopup";

type SearchProductResult = {
  id: string;
  slug: string;
  name: string;
  description: string;
  priceCents: number;
  currency: string;
  images?: unknown;
  thumbnail?: string;
};

export default function Header() {
  const [open, setOpen] = useState(false);
  const [hide, setHide] = useState(false);
  // const [user, setUser] = useState<{ id: string; email: string; name: string } | null>(null); // Removed user state
  const [cartCount, setCartCount] = useState(0);
  const [cartCountLoaded, setCartCountLoaded] = useState(false);

  // Search state
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchProductResult[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [selectedResultIndex, setSelectedResultIndex] = useState(-1);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const blurTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const router = useRouter();

  // Load cart count from localStorage
  useEffect(() => {
    const updateCartCount = () => {
      try {
        const cartDataStr = localStorage.getItem("cart");
        if (cartDataStr) {
          const parsed = JSON.parse(cartDataStr);
          let items: Array<{quantity: number}> = [];
          if (Array.isArray(parsed)) {
            // Legacy array format
            items = parsed;
          } else {
            // New object format
            items = parsed.items || [];
          }
          const count = items.reduce((sum, item) => sum + (item?.quantity || 0), 0);
          setCartCount(count);
        } else {
          setCartCount(0);
        }
      } catch (error) {
        console.error("Failed to parse cart data:", error);
        setCartCount(0);
      }
    };

    updateCartCount();
    setCartCountLoaded(true);

    // Listen for storage changes from other tabs
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === "cart") {
        updateCartCount();
        setCartCountLoaded(true);
      }
    };

    window.addEventListener("storage", handleStorageChange);
    // Listen for custom cart updates in same tab
    const handleCartUpdated = () => {
      updateCartCount();
      setCartCountLoaded(true);
    };
    window.addEventListener("cartUpdated", handleCartUpdated);

    return () => {
      window.removeEventListener("storage", handleStorageChange);
      window.removeEventListener("cartUpdated", handleCartUpdated);
    };
  }, []);
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const searchString = searchParams?.toString() ?? "";
  const currentRouteKey = `${pathname}${searchString ? `?${searchString}` : ""}`;
  // Match SSR first paint (ignore session); WinterPairPopup effect syncs dismiss.
  const [winterBannerVisible, setWinterBannerVisible] = useState(() =>
    shouldShowWinterPromoBanner(pathname, new Date(), { readSession: false }),
  );
  const onWinterBannerVisibility = useCallback((visible: boolean) => {
    setWinterBannerVisible(visible);
  }, []);

  const productSlug = pathname?.startsWith("/products/")
    ? pathname.slice("/products/".length).split("/")[0] ?? ""
    : "";
  const apparelProductActive = Boolean(productSlug && isApparelSlug(productSlug));
  const apparelActive =
    Boolean(pathname?.startsWith("/apparel")) || apparelProductActive;
  const footwearNavActive =
    Boolean(pathname?.startsWith("/products")) && !apparelProductActive;

  const navigateTo = (href: string) => {
    if (href === currentRouteKey) return;
    router.push(href);
  };

  useEffect(() => {
    let lastY = window.scrollY;
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const y = window.scrollY;
        // Keep the bar visible while the hamburger menu is open.
        if (open || y < 48) {
          setHide(false);
          lastY = y;
          return;
        }
        const delta = y - lastY;
        // Trackpads emit tiny up/down jitter. Ignore it so the bar does
        // not translate in and out on a small scroll.
        if (Math.abs(delta) < 12) return;
        setHide(delta > 0 && y > 80);
        lastY = y;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [open]);

  // Full-height drawer: lock page scroll + Escape to close.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // Close the drawer on navigation so it never stacks with the next page.
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // Cleanup blur timeout on unmount
  useEffect(() => {
    return () => {
      if (blurTimeoutRef.current) {
        clearTimeout(blurTimeoutRef.current);
      }
    };
  }, []);

  // Search functionality
  const performSearch = async (query: string) => {
    if (!query.trim()) {
      setSearchResults([]);
      setSearchLoading(false);
      return;
    }

    setSearchLoading(true);
    try {
      const response = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
      if (response.ok) {
        const data = await response.json();
        setSearchResults(data.products || []);
      } else {
        setSearchResults([]);
      }
    } catch (error) {
      console.error("Search error:", error);
      setSearchResults([]);
    } finally {
      setSearchLoading(false);
    }
  };

  const debouncedSearch = (query: string) => {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }
    searchTimeoutRef.current = setTimeout(() => performSearch(query), 300);
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const query = e.target.value;
    setSearchQuery(query);
    setSelectedResultIndex(-1);
    debouncedSearch(query);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchResults.length > 0 && selectedResultIndex >= 0) {
      const selectedProduct = searchResults[selectedResultIndex];
      navigateTo(`/products/${selectedProduct.slug}`);
      setSearchQuery("");
      setSearchResults([]);
      setSearchFocused(false);
      searchInputRef.current?.blur();
    } else if (searchQuery.trim()) {
      navigateTo(`/products?q=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery("");
      setSearchResults([]);
      setSearchFocused(false);
      searchInputRef.current?.blur();
    }
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent) => {
    if (!searchResults.length) return;

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setSelectedResultIndex(prev =>
          prev < searchResults.length - 1 ? prev + 1 : prev
        );
        break;
      case "ArrowUp":
        e.preventDefault();
        setSelectedResultIndex(prev => prev > 0 ? prev - 1 : -1);
        break;
      case "Enter":
        e.preventDefault();
        if (selectedResultIndex >= 0) {
          const selectedProduct = searchResults[selectedResultIndex];
          navigateTo(`/products/${selectedProduct.slug}`);
          setSearchQuery("");
          setSearchResults([]);
          setSearchFocused(false);
          searchInputRef.current?.blur();
        }
        break;
      case "Escape":
        setSearchResults([]);
        setSearchFocused(false);
        searchInputRef.current?.blur();
        break;
    }
  };

  const handleSearchFocus = () => {
    setSearchFocused(true);
  };

  const handleSearchBlur = () => {
    // Clear any existing blur timeout
    if (blurTimeoutRef.current) {
      clearTimeout(blurTimeoutRef.current);
    }
    // Delay hiding to allow clicks on results
    blurTimeoutRef.current = setTimeout(() => {
      setSearchFocused(false);
      setSelectedResultIndex(-1);
    }, 150);
  };

  const handleResultClick = (productSlug: string, e?: React.MouseEvent) => {
    // Prevent blur from hiding the dropdown before navigation
    if (blurTimeoutRef.current) {
      clearTimeout(blurTimeoutRef.current);
      blurTimeoutRef.current = null;
    }
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    navigateTo(`/products/${productSlug}`);
    setSearchQuery("");
    setSearchResults([]);
    setSearchFocused(false);
    searchInputRef.current?.blur();
  };

  if (pathname?.startsWith("/orders") || pathname?.startsWith("/message")) {
    return null;
  }

  const spacerClass = winterBannerVisible ? "h-[calc(5rem+2.5rem)]" : "h-20";

  return (
    <>
      <header className={`site-header fixed inset-x-0 top-0 z-50 backdrop-blur supports-[backdrop-filter]:bg-neutral-950/70 bg-neutral-950/80 border-b border-white/10 will-change-transform [backface-visibility:hidden] ${hide ? "-translate-y-full" : "translate-y-0"}`}>
        <WinterPairPopup onVisibilityChange={onWinterBannerVisibility} />
        <div className="container flex h-20 items-center gap-4">
          {/* Left cluster: brand + nav */}
          <div className="flex items-center gap-6">
            <Link href="/" className="flex items-center gap-3" aria-label="Voronyz home">
              <LogoMark size={40} tone="light" animate={false} priority />
              <span className="font-logo text-lg sm:text-xl font-semibold tracking-[0.2em] text-white">VORONYZ</span>
            </Link>
            <nav className="hidden xl:flex items-center gap-1 ml-2 min-w-0">
              <Link
                href="/products"
                className={`relative shrink-0 whitespace-nowrap uppercase tracking-[0.2em] text-[11px] xl:text-[12px] font-bold rounded-full px-3.5 py-2 ring-1 ring-transparent transition hover:ring-white/15 hover:text-white hover:bg-white/[.06] ${footwearNavActive ? "text-white" : "text-white/70"}`}
              >
                <span>All Footwear</span>
                <span className={`pointer-events-none absolute left-3.5 right-3.5 -bottom-[2px] h-[2px] rounded-full bg-white/70 transition-opacity ${footwearNavActive ? "opacity-100" : "opacity-0"}`} aria-hidden />
              </Link>
              <Link
                href="/apparel"
                className={`relative shrink-0 whitespace-nowrap uppercase tracking-[0.2em] text-[11px] xl:text-[12px] font-bold rounded-full px-3.5 py-2 ring-1 ring-transparent transition hover:ring-white/15 hover:text-white hover:bg-white/[.06] ${apparelActive ? "text-white" : "text-white/70"}`}
              >
                <span>Apparel</span>
                <span className={`pointer-events-none absolute left-3.5 right-3.5 -bottom-[2px] h-[2px] rounded-full bg-white/70 transition-opacity ${apparelActive ? "opacity-100" : "opacity-0"}`} aria-hidden />
              </Link>
              <Link
                href="/accessories"
                className={`relative shrink-0 whitespace-nowrap uppercase tracking-[0.2em] text-[11px] xl:text-[12px] font-bold rounded-full px-3.5 py-2 ring-1 ring-transparent transition hover:ring-white/15 hover:text-white hover:bg-white/[.06] ${pathname?.startsWith("/accessories") ? "text-white" : "text-white/70"}`}
              >
                <span>Engineering</span>
                <span className={`pointer-events-none absolute left-3.5 right-3.5 -bottom-[2px] h-[2px] rounded-full bg-white/70 transition-opacity ${pathname?.startsWith("/accessories") ? "opacity-100" : "opacity-0"}`} aria-hidden />
              </Link>
              <Link
                href="/health"
                className={`relative shrink-0 whitespace-nowrap uppercase tracking-[0.2em] text-[11px] xl:text-[12px] font-bold rounded-full px-3.5 py-2 ring-1 ring-transparent transition hover:ring-white/15 hover:text-white hover:bg-white/[.06] ${pathname?.startsWith("/health") ? "text-white" : "text-white/70"}`}
              >
                <span>Collaborative</span>
                <span className={`pointer-events-none absolute left-3.5 right-3.5 -bottom-[2px] h-[2px] rounded-full bg-white/70 transition-opacity ${pathname?.startsWith("/health") ? "opacity-100" : "opacity-0"}`} aria-hidden />
              </Link>
              <Link
                href="/gallery"
                className={`relative shrink-0 whitespace-nowrap uppercase tracking-[0.2em] text-[11px] xl:text-[12px] font-bold rounded-full px-3.5 py-2 ring-1 ring-transparent transition hover:ring-white/15 hover:text-white hover:bg-white/[.06] ${pathname?.startsWith("/gallery") ? "text-white" : "text-white/70"}`}
              >
                <span>Gallery</span>
                <span className={`pointer-events-none absolute left-3.5 right-3.5 -bottom-[2px] h-[2px] rounded-full bg-white/70 transition-opacity ${pathname?.startsWith("/gallery") ? "opacity-100" : "opacity-0"}`} aria-hidden />
              </Link>
              <Link
                href="/sustainability"
                className={`relative shrink-0 whitespace-nowrap uppercase tracking-[0.2em] text-[11px] xl:text-[12px] font-bold rounded-full px-3.5 py-2 ring-1 ring-transparent transition hover:ring-white/15 hover:text-white hover:bg-white/[.06] ${pathname === "/sustainability" ? "text-white" : "text-white/70"}`}
              >
                <span>Sustainability</span>
                <span className={`pointer-events-none absolute left-3.5 right-3.5 -bottom-[2px] h-[2px] rounded-full bg-white/70 transition-opacity ${pathname === "/sustainability" ? "opacity-100" : "opacity-0"}`} aria-hidden />
              </Link>
              <Link
                href="/about"
                className={`relative shrink-0 whitespace-nowrap uppercase tracking-[0.2em] text-[11px] xl:text-[12px] font-bold rounded-full px-3.5 py-2 ring-1 ring-transparent transition hover:ring-white/15 hover:text-white hover:bg-white/[.06] ${pathname === "/about" ? "text-white" : "text-white/70"}`}
              >
                <span>About</span>
                <span className={`pointer-events-none absolute left-3.5 right-3.5 -bottom-[2px] h-[2px] rounded-full bg-white/70 transition-opacity ${pathname === "/about" ? "opacity-100" : "opacity-0"}`} aria-hidden />
              </Link>
            </nav>
          </div>

          {/* Middle: search — show from lg so tablet uses hamburger with full menu */}
          <div className="hidden lg:block flex-1 min-w-0">
            <div className="relative max-w-xl ml-2">
              <form
                onSubmit={handleSearchSubmit}
                className="relative"
                role="search"
              >
                <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-white/60" aria-hidden>
                  {searchLoading ? (
                    <LogoMark size={16} tone="light" />
                  ) : (
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.5"/>
                      <path d="M20 20l-3.2-3.2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                    </svg>
                  )}
                </span>
                <input
                  ref={searchInputRef}
                  type="search"
                  placeholder="Search products..."
                  value={searchQuery}
                  onChange={handleSearchChange}
                  onKeyDown={handleSearchKeyDown}
                  onFocus={handleSearchFocus}
                  onBlur={handleSearchBlur}
                  className="w-full rounded-[2px] bg-white/[.06] ring-1 ring-white/10 focus:ring-2 focus:ring-white/25 focus:bg-white/[.12] pl-10 pr-5 py-2.5 text-sm text-white placeholder:text-white/50 transition-all duration-200 hover:bg-white/[.08] hover:ring-white/15"
                  aria-label="Search products"
                  autoComplete="off"
                />
              </form>

              {/* Search Results Dropdown */}
              {searchFocused && (searchQuery.trim() || searchResults.length > 0) && (
                <div className="absolute top-full left-0 right-0 mt-2 bg-neutral-900/95 backdrop-blur-md border border-white/10 rounded-2xl shadow-2xl z-50 max-h-96 overflow-hidden animate-in fade-in-0 zoom-in-95 duration-200">
                  {searchResults.length > 0 ? (
                    <div className="py-2">
                      {searchResults.map((product, index) => {
                        const cover = getProductThumbnail({ slug: product.slug, images: product.images });
                        const thumbFit = isAccessorySlug(product.slug)
                          ? "object-contain bg-neutral-100"
                          : `object-cover ${apparelCoverObjectPositionClass(cover)}`;
                        return (
                          <button
                            key={product.id}
                            onMouseDown={(e) => {
                              e.preventDefault();
                              handleResultClick(product.slug, e);
                            }}
                            className={`w-full px-4 py-3 text-left hover:bg-white/5 transition-all duration-150 flex items-center gap-3 group ${
                              index === selectedResultIndex ? "bg-white/10" : ""
                            }`}
                          >
                            <div className="w-12 h-12 rounded-lg overflow-hidden flex-shrink-0 ring-1 ring-white/10 group-hover:ring-white/20 transition-colors bg-white">
                              <Image
                                src={cover}
                                alt={product.name}
                                width={48}
                                height={48}
                                className={`w-full h-full ${thumbFit} transition-transform duration-200 group-hover:scale-105`}
                                priority={index < 3}
                              />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="text-sm font-medium text-white line-clamp-2 group-hover:text-white/95">{product.name}</div>
                              <div className="text-xs text-white/70 truncate group-hover:text-white/80">{product.description}</div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  ) : searchQuery.trim() && !searchLoading ? (
                    <div className="px-4 py-8 text-center text-white/60">
                      <div className="text-sm mb-2">No products found for &quot;{searchQuery}&quot;</div>
                      <button
                        onClick={() => {
                          router.push(`/products?q=${encodeURIComponent(searchQuery)}`);
                          setSearchQuery("");
                          setSearchResults([]);
                          setSearchFocused(false);
                          searchInputRef.current?.blur();
                        }}
                        className="text-xs text-white/80 hover:text-white underline transition-colors"
                      >
                        View all products →
                      </button>
                    </div>
                  ) : searchLoading ? (
                    <div className="px-4 py-10 flex items-center justify-center">
                      <LogoLoader size="sm" tone="light" label="Searching" />
                    </div>
                  ) : null}
                </div>
              )}
            </div>
          </div>

          {/* Right: actions */}
          <div className="ml-auto flex items-center gap-3">
            <Link href="/cart" className="relative">
              <Button variant="secondary" size="md" className="rounded-[2px] ring-white/20 text-white hover:bg-white/10" data-header-cart-button="">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                  <path d="M3 3h2l.4 2M7 13h9l3-8H6.4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  <circle cx="9" cy="19" r="1.5" fill="currentColor"/>
                  <circle cx="17" cy="19" r="1.5" fill="currentColor"/>
                </svg>
              </Button>
              {cartCountLoaded && cartCount > 0 && (
                <span className="absolute -right-2 -top-2 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-white text-black px-1 text-xs font-medium">{cartCount}</span>
              )}
            </Link>
            {/* Menu toggle — mobile/tablet only; desktop keeps the inline nav links. */}
            <button
              className="relative flex h-10 w-10 items-center justify-center rounded-[2px] ring-1 ring-white/15 text-white transition-all duration-200 hover:bg-white/10 hover:ring-white/25 active:scale-95 xl:hidden"
              onClick={() => setOpen(!open)}
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
            >
              <div className="w-[18px] h-[14px] relative flex flex-col justify-between">
                <span
                  className={`absolute top-0 left-0 right-0 h-[2px] rounded-full bg-white origin-center transition-all duration-300 ease-[cubic-bezier(0.77,0,0.18,1)] ${
                    open ? 'top-1/2 -translate-y-1/2 rotate-45' : ''
                  }`}
                />
                <span
                  className={`absolute top-1/2 -translate-y-1/2 left-0 right-0 h-[2px] rounded-full bg-white transition-all duration-300 ease-[cubic-bezier(0.77,0,0.18,1)] ${
                    open ? 'opacity-0 scale-x-0' : ''
                  }`}
                />
                <span
                  className={`absolute bottom-0 left-0 right-0 h-[2px] rounded-full bg-white origin-center transition-all duration-300 ease-[cubic-bezier(0.77,0,0.18,1)] ${
                    open ? 'bottom-1/2 translate-y-1/2 -rotate-45' : ''
                  }`}
                />
              </div>
            </button>
          </div>
        </div>
      </header>
      {/* Fixed chrome no longer occupies flow. Spacer matches nav (+ Winter banner). */}
      <div
        className={spacerClass}
        aria-hidden
        data-site-header-spacer=""
        data-winter-banner={winterBannerVisible ? "1" : "0"}
      />

      {/* One full-height mobile menu drawer — no stacked drop-down strips. */}
      <div
        className={`fixed inset-0 z-[60] xl:hidden transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          open ? "visible opacity-100" : "invisible pointer-events-none opacity-0"
        }`}
      >
        <div
          className="absolute inset-0 bg-black/70 backdrop-blur-sm"
          onClick={() => setOpen(false)}
          aria-hidden
        />

        <div
          className={`absolute inset-y-0 right-0 flex h-[100dvh] w-full max-w-md flex-col bg-neutral-950 text-white shadow-2xl transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            open ? "translate-x-0" : "translate-x-full"
          }`}
          role="dialog"
          aria-modal="true"
          aria-label="Site menu"
        >
          <div className="flex h-20 shrink-0 items-center justify-between border-b border-white/10 px-5">
            <span className="font-logo text-sm font-semibold tracking-[0.2em]">
              MENU
            </span>
            <button
              type="button"
              className="flex h-10 w-10 items-center justify-center rounded-[2px] ring-1 ring-white/15 transition hover:bg-white/10"
              onClick={() => setOpen(false)}
              aria-label="Close menu"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden>
                <path
                  d="M6 6l12 12M18 6L6 18"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto overscroll-contain px-4 py-5 no-scrollbar">
            <div className="mb-4">
              <form
                onSubmit={(e) => {
                  handleSearchSubmit(e);
                  setOpen(false);
                }}
                className="relative"
                role="search"
              >
                <span
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-white/60"
                  aria-hidden
                >
                  {searchLoading ? (
                    <LogoMark size={16} tone="light" />
                  ) : (
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <circle
                        cx="11"
                        cy="11"
                        r="7"
                        stroke="currentColor"
                        strokeWidth="1.5"
                      />
                      <path
                        d="M20 20l-3.2-3.2"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                      />
                    </svg>
                  )}
                </span>
                <input
                  type="search"
                  placeholder="Search products..."
                  value={searchQuery}
                  onChange={handleSearchChange}
                  onKeyDown={handleSearchKeyDown}
                  onFocus={handleSearchFocus}
                  className="w-full rounded-[2px] bg-white/[.06] ring-1 ring-white/10 focus:ring-2 focus:ring-white/25 focus:bg-white/[.12] pl-10 pr-5 py-3 text-sm text-white placeholder:text-white/50"
                  aria-label="Search products"
                  autoComplete="off"
                />
              </form>
              {searchFocused && (searchQuery.trim() || searchResults.length > 0) ? (
                <div className="mt-2 max-h-64 overflow-y-auto rounded-2xl border border-white/10 bg-neutral-900/95">
                  {searchResults.length > 0 ? (
                    <div className="py-1">
                      {searchResults.map((product, index) => {
                        const cover = getProductThumbnail({
                          slug: product.slug,
                          images: product.images,
                        });
                        const thumbFit = isAccessorySlug(product.slug)
                          ? "object-contain bg-neutral-100"
                          : `object-cover ${apparelCoverObjectPositionClass(cover)}`;
                        return (
                          <button
                            key={`mobile-${product.id}`}
                            type="button"
                            onMouseDown={(e) => {
                              e.preventDefault();
                              handleResultClick(product.slug, e);
                              setOpen(false);
                            }}
                            className={`flex w-full items-center gap-3 px-3 py-2.5 text-left transition ${
                              index === selectedResultIndex
                                ? "bg-white/10"
                                : "hover:bg-white/5"
                            }`}
                          >
                            <div className="h-11 w-11 flex-shrink-0 overflow-hidden rounded-lg bg-white ring-1 ring-white/10">
                              <Image
                                src={cover}
                                alt={product.name}
                                width={44}
                                height={44}
                                className={`h-full w-full ${thumbFit}`}
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="truncate text-sm font-medium text-white">
                                {product.name}
                              </div>
                              <div className="truncate text-xs text-white/60">
                                {product.description}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  ) : searchQuery.trim() && !searchLoading ? (
                    <div className="px-4 py-6 text-center text-sm text-white/60">
                      No products found for &quot;{searchQuery}&quot;
                    </div>
                  ) : searchLoading ? (
                    <div className="flex items-center justify-center px-4 py-8">
                      <LogoLoader size="sm" tone="light" label="Searching" />
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
            <div className="flex flex-col gap-1">
              <Link
                href="/cart"
                className={`flex items-center gap-3 rounded-[2px] px-4 py-3.5 text-[15px] font-bold uppercase tracking-[0.2em] transition-all duration-200 ${
                  pathname === "/cart"
                    ? "bg-white/10 text-white"
                    : "text-white/70 hover:bg-white/[.06] hover:text-white"
                }`}
                onClick={() => setOpen(false)}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                  <path d="M3 3h2l.4 2M7 13h9l3-8H6.4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  <circle cx="9" cy="19" r="1.5" fill="currentColor"/>
                  <circle cx="17" cy="19" r="1.5" fill="currentColor"/>
                </svg>
                <span>Cart</span>
                {cartCountLoaded && cartCount > 0 && (
                  <span className="ml-auto inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1.5 text-xs font-semibold text-black">
                    {cartCount}
                  </span>
                )}
              </Link>
              <div className="my-2 h-px bg-white/10" />
              {(
                [
                  { href: "/products", label: "All Footwear", active: footwearNavActive },
                  { href: "/apparel", label: "Apparel", active: apparelActive },
                  { href: "/accessories", label: "Engineering", active: Boolean(pathname?.startsWith("/accessories")) },
                  { href: "/health", label: "Collaborative", active: Boolean(pathname?.startsWith("/health")) },
                  { href: "/gallery", label: "Gallery", active: Boolean(pathname?.startsWith("/gallery")) },
                  { href: "/reviews", label: "Reviews", active: Boolean(pathname?.startsWith("/reviews")) },
                  { href: "/sustainability", label: "Sustainability", active: pathname === "/sustainability" },
                  { href: "/about", label: "About", active: pathname === "/about" },
                ] as const
              ).map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 rounded-[2px] px-4 py-3.5 text-[15px] font-bold uppercase tracking-[0.2em] transition-all duration-200 ${
                    item.active
                      ? "bg-white/10 text-white"
                      : "text-white/70 hover:bg-white/[.06] hover:text-white"
                  }`}
                  onClick={() => setOpen(false)}
                >
                  {item.active ? (
                    <span className="h-5 w-1 flex-shrink-0 rounded-full bg-white/80" />
                  ) : null}
                  {item.label}
                </Link>
              ))}
            </div>
          </nav>
        </div>
      </div>
    </>
  );
}



