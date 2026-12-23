"use client";
import { useState, useEffect } from "react";
import { formatCentsAsCurrency } from "@/lib/money";
import {
  countSlidesQuantityInCart,
  getDiscountedUnitPriceCents,
  getOneFreeItemLineIndex,
  getOneFreeItemOffCents,
  getTonight10OffCents,
  getTonight10SlidesLineIndex,
  isOneItemFreeDiscountCode,
  isPink2GroupDealCode,
  isTonight10DiscountCode,
  isValidDiscountCode,
  KNOWN_DISCOUNTED_UNIT_PRICES,
  normalizeDiscountCode,
} from "@/lib/discountPricing";
import {
  CREATOR_DEPOSIT_CENTS,
  getCreatorDepositOffCents,
  looksLikeCreatorCode,
  normalizeCreatorCode,
} from "@/lib/creatorCodes";
import { readTrybeAttribution } from "@/lib/trybeClient";
import {
  getAnalyticsSessionId,
  getAnalyticsVisitorId,
  getFirstTouchSource,
  trackCartView,
  trackCheckoutStarted,
} from "@/lib/analyticsClient";
import {
  AFFILIATE_ORDER_DISCOUNT_CENTS,
  applyOrderLevelDiscountCents,
} from "@/lib/affiliateApproveLogic";
import { clearDiscountUrgencySession } from "@/lib/discountUrgencySession";
import {
  getWinterPairTarget,
  isWinterPairEnabled,
  isWinterPairSeason,
  writeWinterPairOptIn,
  winterPairStacksWithDiscountCode,
  WINTER_PAIR_EVENT,
} from "@/lib/winterPair";
import { resolveIsPreOrder } from "@/lib/preorder";
import { RECOVERY_AIR_SLIDES_PRICE_CENTS } from "@/lib/footwear";
import {
  cartHasInsurableItems,
  cartNeedsShippingAddress,
  getShippingInsuranceCents,
  isShippingInsuranceRequested,
  SHIPPING_INSURANCE_CENTS_PER_ITEM,
  SHIPPING_INSURANCE_DESCRIPTION,
} from "@/lib/shippingInsurance";
import { STL_FILES_SLUG, isDigitalProductSlug } from "@/lib/stlFiles";
import {
  INTERNATIONAL_SHIPPING_CENTS,
  internationalShippingCents,
  isDomesticCountry,
  type VerifiedShipping,
} from "@/lib/shippingAddress";
import AddressAutocomplete from "@/components/cart/AddressAutocomplete";
import Image from "next/image";
import Link from "next/link";
import LogoLoader from "@/components/ui/LogoLoader";
import { catalogUnitPriceCents, getApparelSizeOffer } from "@/lib/apparel";
import ComplementaryRecs from "@/components/products/ComplementaryRecs";
import { getComplementaryRecommendations } from "@/lib/complementaryRecommendations";
import { trailMixFlavorLabel } from "@/lib/trailMix";
import {
  getCelticMistBogoOffCents,
  getCelticMistProduct,
  isCelticMistSlug,
} from "@/lib/celticMist";
import { footwearSizeDisplayLabel } from "@/lib/footwearSizing";
import {
  buildShareableCartPath,
  parseShareableCartSearchParams,
  type ShareableCartLine,
} from "@/lib/shareableCart";

interface CartItem {
  id: string;
  productName?: string;
  image?: string;
  variantId: string;
  quantity: number;
  // Base (non-discounted) unit price. Older carts may only have `priceCents`.
  priceCents: number;
  basePriceCents?: number;
  variant: { name: string };
  attributes?: { size?: number | string; color?: string; gender?: string; fulfillment?: string };
  productSlug?: string;
  studentName?: string;
  /** Pay-now waitlist item — ships when the product arrives. */
  isPreOrder?: boolean;
}

interface CartData {
  items: CartItem[];
  discountCode: string | null;
  shippingInsurance?: boolean;
}

const SHIPPING_STORAGE_KEY = "checkoutShipping";

export default function CartClient() {
  const [items, setItems] = useState<CartItem[]>([]);
  const [discountCode, setDiscountCode] = useState<string | null>(null);
  const [winterPair, setWinterPair] = useState(false);
  const [shippingInsurance, setShippingInsurance] = useState(false);
  const [shipping, setShipping] = useState<VerifiedShipping | null>(null);
  const [inputValue, setInputValue] = useState("");
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [isCardCheckingOut, setIsCardCheckingOut] = useState(false);
  const [isNanoCheckingOut, setIsNanoCheckingOut] = useState(false);
  /** Codes validated this session via POST /api/discounts/validate (never a public list). */
  const [validatedDiscountCodes, setValidatedDiscountCodes] = useState<Set<string>>(
    new Set()
  );
  const [affiliateDiscountCodes, setAffiliateDiscountCodes] = useState<Set<string>>(
    new Set()
  );
  /** Validated unused creator codes (CREATOR-XXXXXX) accepted in this session. */
  const [creatorDiscountCodes, setCreatorDiscountCodes] = useState<Set<string>>(
    new Set()
  );
  const [validatingCreator, setValidatingCreator] = useState(false);
  const [shareNotice, setShareNotice] = useState("");
  const [shareImporting, setShareImporting] = useState(false);
  const stripeBusy = isCheckingOut || isCardCheckingOut;

  const rememberValidatedCode = (
    code: string,
    kind: "catalog" | "affiliate" = "catalog"
  ) => {
    const normalized = normalizeDiscountCode(code);
    if (!normalized) return;
    setValidatedDiscountCodes((prev) => new Set(prev).add(normalized));
    if (kind === "affiliate") {
      setAffiliateDiscountCodes((prev) => new Set(prev).add(normalized));
    }
  };

  const validateDiscountCodeRemote = async (
    code: string
  ): Promise<
    | { valid: true; code: string; kind: "catalog" | "affiliate" }
    | { valid: false; error?: string }
  > => {
    const normalized = normalizeDiscountCode(code);
    if (!normalized) return { valid: false, error: "Discount code is required." };
    try {
      const res = await fetch("/api/discounts/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: normalized }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        valid?: boolean;
        code?: string;
        kind?: string;
        error?: string;
      };
      if (!res.ok || !data.valid || typeof data.code !== "string") {
        return {
          valid: false,
          error:
            typeof data.error === "string" ? data.error : "Invalid discount code.",
        };
      }
      const kind = data.kind === "affiliate" ? "affiliate" : "catalog";
      rememberValidatedCode(data.code, kind);
      return { valid: true, code: data.code, kind };
    } catch {
      // Offline / transient: allow known catalog codes; checkout still enforces.
      if (isValidDiscountCode(normalized)) {
        rememberValidatedCode(normalized, "catalog");
        return { valid: true, code: normalized, kind: "catalog" };
      }
      return { valid: false, error: "Could not validate discount code." };
    }
  };

  const isCreatorCodeApplied = (code: string | null | undefined) => {
    const normalized = normalizeCreatorCode(code);
    return Boolean(normalized && creatorDiscountCodes.has(normalized));
  };

  const getBaseUnitPriceCents = (it: CartItem) => {
    const stored = typeof it.basePriceCents === "number" ? it.basePriceCents : it.priceCents;
    return catalogUnitPriceCents({
      productSlug: it.productSlug,
      size: it.attributes?.size != null ? String(it.attributes.size) : undefined,
      color: it.variant?.name,
      quantity: it.quantity,
      fallbackCents: stored,
    });
  };

  const unitPriceForItem = (it: CartItem, code: string | null) =>
    getDiscountedUnitPriceCents(getBaseUnitPriceCents(it), code, {
      productSlug: it.productSlug,
      productName: it.productName,
      slidesQuantityInCart: countSlidesQuantityInCart(items),
    });

  useEffect(() => {
    try {
      const stored = sessionStorage.getItem(SHIPPING_STORAGE_KEY);
      if (stored) setShipping(JSON.parse(stored) as VerifiedShipping);
    } catch {
      sessionStorage.removeItem(SHIPPING_STORAGE_KEY);
    }
  }, []);

  const updateShipping = (next: VerifiedShipping | null) => {
    setShipping(next);
    try {
      if (next) sessionStorage.setItem(SHIPPING_STORAGE_KEY, JSON.stringify(next));
      else sessionStorage.removeItem(SHIPPING_STORAGE_KEY);
    } catch {
      // Storage can be unavailable (private mode); the address just won't persist.
    }
  };

  useEffect(() => {
    trackCartView();
  }, []);

  useEffect(() => {
    // Load cart from localStorage
    try {
      const cartDataStr = localStorage.getItem("cart");
      if (cartDataStr) {
        const parsed = JSON.parse(cartDataStr) as CartData;
        let loadedItems: CartItem[];
        if (Array.isArray(parsed)) {
          // Legacy array format, migrate
          loadedItems = parsed.map((item: unknown) => ({ ...(item as CartItem) }));
          setItems(loadedItems);
          setDiscountCode(null);
          setShippingInsurance(false);
          saveCart({ items: loadedItems, discountCode: null, shippingInsurance: false });
        } else {
          const normalizedCode = normalizeDiscountCode(parsed.discountCode);
          const loadedInsurance = isShippingInsuranceRequested(parsed.shippingInsurance);
          loadedItems = (parsed.items || []).map((it) => {
            // Migrate to always have a base unit price.
            const base = typeof it.basePriceCents === "number" ? it.basePriceCents : it.priceCents;

            // Heuristic: older carts used to overwrite `priceCents` when a coupon was applied.
            // If we have a coupon and the stored "base" looks like one of the coupon prices,
            // restore the typical base price so clearing the coupon works as expected.
            const looksLikeCouponPrice = KNOWN_DISCOUNTED_UNIT_PRICES.has(base);
            const repairedBase =
              normalizedCode && isValidDiscountCode(normalizedCode) && looksLikeCouponPrice
                ? RECOVERY_AIR_SLIDES_PRICE_CENTS
                : base;

            return {
              ...it,
              basePriceCents: repairedBase,
              priceCents: repairedBase, // keep backwards compatibility for any code reading `priceCents`
            };
          });
          setItems(loadedItems);
          setDiscountCode(normalizedCode);
          setShippingInsurance(loadedInsurance);
          // Persist the normalized/migrated shape so pricing stays consistent.
          saveCart({
            items: loadedItems,
            discountCode: normalizedCode,
            shippingInsurance: loadedInsurance,
          });
        }
      }
    } catch (error) {
      console.error("Failed to load cart from localStorage:", error);
      localStorage.removeItem("cart");
    }
    setIsLoading(false);
  }, []);

  // Re-validate a persisted catalog/affiliate code without ever fetching the full code list.
  useEffect(() => {
    if (!discountCode || looksLikeCreatorCode(discountCode)) return;
    const normalized = normalizeDiscountCode(discountCode);
    if (!normalized || validatedDiscountCodes.has(normalized)) return;
    let cancelled = false;
    (async () => {
      const result = await validateDiscountCodeRemote(normalized);
      if (cancelled) return;
      if (!result.valid) {
        // Drop deleted / expired codes from the cart so totals stay honest.
        const migratedItems = items.map((it) => {
          const base = getBaseUnitPriceCents(it);
          return { ...it, basePriceCents: base, priceCents: base };
        });
        saveCart({
          items: migratedItems,
          discountCode: null,
          shippingInsurance,
        });
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- validate once when cart code appears
  }, [discountCode]);

  // Re-validate a creator code persisted in the cart.
  useEffect(() => {
    if (!discountCode || !looksLikeCreatorCode(discountCode)) return;
    const normalized = normalizeCreatorCode(discountCode);
    if (!normalized || creatorDiscountCodes.has(normalized)) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/creator-codes/validate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code: normalized }),
        });
        const data = await res.json().catch(() => ({}));
        if (cancelled) return;
        if (data.valid && typeof data.code === "string") {
          setCreatorDiscountCodes((prev) => new Set(prev).add(data.code));
          return;
        }
        const migratedItems = items.map((it) => {
          const base = getBaseUnitPriceCents(it);
          return { ...it, basePriceCents: base, priceCents: base };
        });
        saveCart({ items: migratedItems, discountCode: null, shippingInsurance });
        setMessage(
          typeof data.error === "string"
            ? data.error
            : "That creator code is no longer valid."
        );
        setTimeout(clearMessage, 3000);
      } catch {
        /* keep code; checkout still enforces */
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- validate once per stored creator code
  }, [discountCode]);

  // Shareable cart links: ?items=slug:color:size:gender:qty&code=FAM45
  // Also keeps legacy ?discount= toast support.
  useEffect(() => {
    if (isLoading) return;
    let cancelled = false;
    (async () => {
      try {
        const params = new URLSearchParams(window.location.search);
        const shared = parseShareableCartSearchParams(params);
        const hasShareItems = shared.items.length > 0;
        const fromLink = shared.code;
        const linkValidation = fromLink
          ? await validateDiscountCodeRemote(fromLink)
          : null;
        if (cancelled) return;

        if (hasShareItems) {
          setShareImporting(true);
          const res = await fetch("/api/cart/resolve", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ items: shared.items }),
          });
          const data = await res.json().catch(() => ({}));
          if (cancelled) return;
          if (!res.ok || !Array.isArray(data.items) || data.items.length === 0) {
            setMessage(
              typeof data.error === "string"
                ? data.error
                : "Could not open that shared cart."
            );
            setShareImporting(false);
            return;
          }
          const nextCode =
            linkValidation?.valid && linkValidation.code
              ? linkValidation.code
              : null;
          const nextItems = (data.items as CartItem[]).map((it) => ({
            ...it,
            basePriceCents:
              typeof it.basePriceCents === "number" ? it.basePriceCents : it.priceCents,
          }));
          saveCart({
            items: nextItems,
            discountCode: nextCode,
            shippingInsurance: false,
          });
          if (nextCode) {
            setInputValue(nextCode);
            setMessage(`Cart loaded with "${nextCode}" applied.`);
          } else {
            setMessage("Shared cart loaded. Review sizes and pay when ready.");
          }
          setShareImporting(false);
        } else if (linkValidation?.valid && linkValidation.code) {
          const applied = linkValidation.code;
          if (discountCode !== applied) {
            const migratedItems = items.map((it) => {
              const base = getBaseUnitPriceCents(it);
              return { ...it, basePriceCents: base, priceCents: base };
            });
            saveCart({
              items: migratedItems,
              discountCode: applied,
              shippingInsurance,
            });
          }
          setInputValue(applied);
          setMessage(`Discount "${applied}" applied from your link!`);
        }

        const url = new URL(window.location.href);
        let dirty = false;
        for (const key of ["items", "code", "discount"]) {
          if (url.searchParams.has(key)) {
            url.searchParams.delete(key);
            dirty = true;
          }
        }
        if (dirty) {
          window.history.replaceState({}, "", url.pathname + (url.search || ""));
        }
      } catch {
        if (!cancelled) setShareImporting(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- import once after local cart load
  }, [isLoading]);

  useEffect(() => {
    // Auto-enable once on narrow viewports (no Continue modal). writeWinterPairOptIn
    // is idempotent — must not sit inside the WINTER_PAIR_EVENT listener or mobile
    // sync ↔ dispatch recurses into "Maximum call stack size exceeded".
    try {
      if (
        isWinterPairSeason() &&
        window.matchMedia("(max-width: 767.98px)").matches
      ) {
        writeWinterPairOptIn();
      }
    } catch {
      /* private mode / matchMedia */
    }
    const sync = () => {
      setWinterPair(isWinterPairEnabled());
    };
    sync();
    window.addEventListener(WINTER_PAIR_EVENT, sync);
    window.addEventListener("storage", sync);
    const mq = window.matchMedia("(max-width: 767.98px)");
    const onViewport = () => {
      try {
        if (
          isWinterPairSeason() &&
          window.matchMedia("(max-width: 767.98px)").matches
        ) {
          writeWinterPairOptIn();
        }
      } catch {
        /* private mode */
      }
      sync();
    };
    mq.addEventListener("change", onViewport);
    return () => {
      window.removeEventListener(WINTER_PAIR_EVENT, sync);
      window.removeEventListener("storage", sync);
      mq.removeEventListener("change", onViewport);
    };
  }, []);

  const clearMessage = () => setMessage("");
  const saveCart = (cartData: CartData) => {
    setItems(cartData.items);
    setDiscountCode(cartData.discountCode);
    setShippingInsurance(Boolean(cartData.shippingInsurance));
    try {
      localStorage.setItem("cart", JSON.stringify(cartData));
      // Dispatch event to update cart count in header
      window.dispatchEvent(new Event('cartUpdated'));
    } catch (error) {
      console.error("Failed to save cart to localStorage:", error);
    }
  };

  const applyCreatorCodeToCart = (code: string, savingsHint?: number) => {
    clearDiscountUrgencySession();
    const migratedItems = items.map((it) => {
      const base = getBaseUnitPriceCents(it);
      return { ...it, basePriceCents: base, priceCents: base };
    });
    const depositOff =
      savingsHint ??
      getCreatorDepositOffCents(
        migratedItems.map((it) => ({
          productSlug: it.productSlug,
          productName: it.productName,
          quantity: it.quantity,
          unitCents: getBaseUnitPriceCents(it),
        }))
      );
    setCreatorDiscountCodes((prev) => new Set(prev).add(code));
    saveCart({ items: migratedItems, discountCode: code, shippingInsurance });
    setInputValue("");
    setMessage(
      depositOff > 0
        ? `Creator code applied — one pair of Recovery Air Slides at ${formatCentsAsCurrency(CREATOR_DEPOSIT_CENTS)} (save ${formatCentsAsCurrency(depositOff)}). Cannot combine with other codes.`
        : `Creator code applied — one pair of Recovery Air Slides at ${formatCentsAsCurrency(CREATOR_DEPOSIT_CENTS)}.`
    );
    setTimeout(clearMessage, 4000);
  };

  const applyDiscount = async () => {
    clearMessage();
    const creatorCandidate = normalizeCreatorCode(inputValue);
    if (creatorCandidate && looksLikeCreatorCode(creatorCandidate)) {
      if (creatorDiscountCodes.has(creatorCandidate)) {
        applyCreatorCodeToCart(creatorCandidate);
        return;
      }
      setValidatingCreator(true);
      try {
        const res = await fetch("/api/creator-codes/validate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code: creatorCandidate }),
        });
        const data = await res.json();
        if (data.valid && typeof data.code === "string") {
          applyCreatorCodeToCart(data.code);
          return;
        }
        setMessage(
          typeof data.error === "string" ? data.error : "Invalid creator code."
        );
        setTimeout(clearMessage, 3000);
        return;
      } catch {
        setMessage("Could not validate creator code.");
        setTimeout(clearMessage, 3000);
        return;
      } finally {
        setValidatingCreator(false);
      }
    }

    const normalized = normalizeDiscountCode(inputValue);
    if (!normalized) {
      setMessage("Invalid discount code.");
      setTimeout(clearMessage, 3000);
      return;
    }

    setValidatingCreator(true);
    try {
      const result = await validateDiscountCodeRemote(normalized);
      if (!result.valid) {
        setMessage(result.error || "Invalid discount code.");
        setTimeout(clearMessage, 3000);
        return;
      }
      const applied = result.code;
      // Manual cart entry must not unlock the short-link urgency timer.
      clearDiscountUrgencySession();
      // Do NOT mutate stored item prices; compute discounted totals from `discountCode` so UI can't desync.
      const migratedItems = items.map((it) => {
        const base = getBaseUnitPriceCents(it);
        return { ...it, basePriceCents: base, priceCents: base };
      });
      const itemSavings = migratedItems.reduce((sum, it) => {
        const base = getBaseUnitPriceCents(it) * it.quantity;
        const discounted = unitPriceForItem(it, applied) * it.quantity;
        return sum + Math.max(0, base - discounted);
      }, 0);
      const itemSubtotal = migratedItems.reduce(
        (sum, it) => sum + unitPriceForItem(it, applied) * it.quantity,
        0
      );
      const oneItemFreeOff = isOneItemFreeDiscountCode(applied)
        ? getOneFreeItemOffCents(
            migratedItems.map((it) => unitPriceForItem(it, applied))
          )
        : 0;
      const tonight10Off = isTonight10DiscountCode(applied)
        ? getTonight10OffCents(
            migratedItems.map((it) => ({
              productSlug: it.productSlug,
              productName: it.productName,
              quantity: it.quantity,
              unitCents: unitPriceForItem(it, applied),
            }))
          )
        : 0;
      const orderOff =
        result.kind === "affiliate" || affiliateDiscountCodes.has(applied)
          ? applyOrderLevelDiscountCents(itemSubtotal, AFFILIATE_ORDER_DISCOUNT_CENTS)
          : 0;
      const savings = itemSavings + oneItemFreeOff + tonight10Off + orderOff;
      saveCart({ items: migratedItems, discountCode: applied, shippingInsurance });
      setInputValue("");
      setMessage(
        savings > 0
          ? `Discount applied — you save ${formatCentsAsCurrency(savings)}!`
          : isPink2GroupDealCode(applied)
            ? "PINK2: Recovery Air Slides $60 each"
            : "Discount applied successfully!"
      );
      setTimeout(clearMessage, 3000);
    } finally {
      setValidatingCreator(false);
    }
  };

  const clearDiscount = () => {
    clearDiscountUrgencySession();
    const migratedItems = items.map((it) => {
      const base = getBaseUnitPriceCents(it);
      return { ...it, basePriceCents: base, priceCents: base };
    });
    saveCart({ items: migratedItems, discountCode: null, shippingInsurance });
    setInputValue("");
    setMessage("Discount removed.");
    setTimeout(clearMessage, 3000);
  };

  function remove(itemId: string) {
    const newItems = items.filter(item => item.id !== itemId);
    const nextInsurance = cartHasInsurableItems(newItems) ? shippingInsurance : false;
    saveCart({ items: newItems, discountCode, shippingInsurance: nextInsurance });
  }

  function updateQuantity(itemId: string, nextQty: number) {
    const qty = Math.min(99, Math.max(1, Number(nextQty) || 1));
    const newItems = items.map((it) => (it.id === itemId ? { ...it, quantity: qty } : it));
    saveCart({ items: newItems, discountCode, shippingInsurance });
  }

  function toggleShippingInsurance(next: boolean) {
    saveCart({ items, discountCode, shippingInsurance: next });
  }

  const creatorCodeActive = isCreatorCodeApplied(discountCode);
  const pricingCode = creatorCodeActive ? null : discountCode;
  const subtotalBeforeDiscount = items.reduce((sum, it) => {
    return sum + getBaseUnitPriceCents(it) * it.quantity;
  }, 0);
  const itemDiscountedSubtotal = items.reduce((sum, it) => {
    return sum + unitPriceForItem(it, pricingCode) * it.quantity;
  }, 0);
  const oneItemFreeOff = isOneItemFreeDiscountCode(pricingCode)
    ? getOneFreeItemOffCents(items.map((it) => unitPriceForItem(it, pricingCode)))
    : 0;
  const freeItemLineIndex = isOneItemFreeDiscountCode(pricingCode)
    ? getOneFreeItemLineIndex(items.map((it) => unitPriceForItem(it, pricingCode)))
    : -1;
  const tonight10Off = isTonight10DiscountCode(pricingCode)
    ? getTonight10OffCents(
        items.map((it) => ({
          productSlug: it.productSlug,
          productName: it.productName,
          quantity: it.quantity,
          unitCents: unitPriceForItem(it, pricingCode),
        }))
      )
    : 0;
  const tonight10LineIndex = isTonight10DiscountCode(pricingCode)
    ? getTonight10SlidesLineIndex(items)
    : -1;
  const creatorDepositOff = creatorCodeActive
    ? getCreatorDepositOffCents(
        items.map((it) => ({
          productSlug: it.productSlug,
          productName: it.productName,
          quantity: it.quantity,
          unitCents: getBaseUnitPriceCents(it),
        }))
      )
    : 0;
  const celticMistBogoOff = getCelticMistBogoOffCents(
    items.map((it) => ({
      productSlug: it.productSlug,
      productName: it.productName,
      size: it.attributes?.size != null ? String(it.attributes.size) : undefined,
      quantity: it.quantity,
      unitCents: unitPriceForItem(it, pricingCode),
    })),
  );
  const orderLevelBase =
    itemDiscountedSubtotal -
    oneItemFreeOff -
    tonight10Off -
    celticMistBogoOff -
    creatorDepositOff;
  const winterPairApplies =
    winterPair &&
    !creatorCodeActive &&
    winterPairStacksWithDiscountCode(pricingCode);
  const winterTarget = winterPairApplies
    ? getWinterPairTarget(
        items.map((it) => ({
          quantity: it.quantity,
          unitCents: unitPriceForItem(it, pricingCode),
        })),
        freeItemLineIndex
      )
    : null;
  const winterOff = winterTarget?.savingsCents ?? 0;
  const orderLevelOff =
    pricingCode && affiliateDiscountCodes.has(pricingCode)
      ? applyOrderLevelDiscountCents(
          orderLevelBase - winterOff,
          AFFILIATE_ORDER_DISCOUNT_CENTS
        )
      : 0;
  const subtotal = orderLevelBase - winterOff - orderLevelOff;
  const discountSavings = Math.max(0, subtotalBeforeDiscount - subtotal);
  const canOfferShippingInsurance = cartHasInsurableItems(items);
  const insuranceEnabled = canOfferShippingInsurance && shippingInsurance;
  const insuranceCents = insuranceEnabled ? getShippingInsuranceCents(items) : 0;
  const needsShippingAddress = cartNeedsShippingAddress(items);
  const digitalOnlyCart =
    items.length > 0 && items.every((it) => isDigitalProductSlug(it.productSlug));
  const shippingReady =
    !needsShippingAddress || Boolean(shipping && shipping.address.name.trim());
  const isInternational =
    needsShippingAddress && shipping
      ? !isDomesticCountry(shipping.address.country)
      : false;
  const internationalCentsRaw =
    needsShippingAddress && shipping
      ? internationalShippingCents(shipping.address.country)
      : 0;
  // Creator sample orders waive the international flat shipping fee (server enforces too).
  const internationalCents = creatorCodeActive ? 0 : internationalCentsRaw;
  const orderTotal = subtotal + insuranceCents + internationalCents;
  const shippingPayload = needsShippingAddress && shipping ? shipping : undefined;
  const hasPreOrderItems = items.some((it) =>
    resolveIsPreOrder({ isPreOrder: it.isPreOrder, productSlug: it.productSlug })
  );
  const cartRecs = getComplementaryRecommendations(
    items.map((it) => ({
      productSlug: it.productSlug,
      name: it.productName,
    }))
  );

  const buildCheckoutItems = () =>
    items.map((item) => ({
      variantId: item.variantId,
      productName: item.productName,
      variantName: item.variant?.name,
      secondaryColor: item.attributes?.color,
      size: item.attributes?.size,
      gender: item.attributes?.gender,
      fulfillment: item.attributes?.fulfillment,
      quantity: item.quantity,
      priceCents: unitPriceForItem(item, pricingCode),
      image: item.image,
      productSlug: item.productSlug,
      studentName: item.studentName,
      isPreOrder: resolveIsPreOrder({
        isPreOrder: item.isPreOrder,
        productSlug: item.productSlug,
      }),
    }));

  const trybeAttributionPayload = () => {
    const { trybeClick, trybeVid } = readTrybeAttribution();
    return {
      ...(trybeClick && { trybeClick }),
      ...(trybeVid && { trybeVid }),
    };
  };

  const analyticsAttributionPayload = () => ({
    analyticsVisitorId: getAnalyticsVisitorId(),
    analyticsSessionId: getAnalyticsSessionId(),
    analyticsSource: getFirstTouchSource(),
  });

  const startStripeCheckout = async (method: "ach" | "card") => {
    if (stripeBusy || isNanoCheckingOut) return;
    if (!shippingReady) {
      setMessage("Enter a shipping address to continue.");
      return;
    }
    const setBusy = method === "ach" ? setIsCheckingOut : setIsCardCheckingOut;
    setBusy(true);
    setMessage("");
    try {
      trackCheckoutStarted({ method: isInternational ? "card" : method });
      const checkoutItems = buildCheckoutItems();
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: checkoutItems,
          discountCode: discountCode || "",
          paymentMethod: isInternational ? "card" : method,
          shippingInsurance: insuranceEnabled,
          shipping: shippingPayload,
          winterPair: creatorCodeActive ? false : winterPair,
          ...trybeAttributionPayload(),
          ...analyticsAttributionPayload(),
          successUrl: `${process.env.NEXT_PUBLIC_SITE_URL || window.location.origin}/checkout/success`,
          cancelUrl: `${process.env.NEXT_PUBLIC_SITE_URL || window.location.origin}/checkout/cancel`,
        }),
      });

      if (!response.ok) {
        const rawText = await response.text();
        console.error("Checkout API error - Status:", response.status, "Raw response:", rawText);
        let errorData: { error?: string; details?: string } = {};
        try {
          errorData = JSON.parse(rawText);
        } catch {
          // Not JSON
        }
        throw new Error(
          errorData.details ||
            errorData.error ||
            rawText ||
            "Failed to create checkout session"
        );
      }

      const { url } = await response.json();
      if (!url) {
        throw new Error("Checkout session did not return a payment URL");
      }
      window.location.href = url;
    } catch (error) {
      console.error("Checkout failed:", error);
      setBusy(false);
      const nextMessage =
        error instanceof Error && error.message
          ? error.message
          : "Checkout failed. Please try again.";
      setMessage(nextMessage);
    }
  };

  const copyShareableCartLink = async () => {
    const lines: ShareableCartLine[] = [];
    for (const it of items) {
      const size =
        it.attributes?.size != null ? String(it.attributes.size) : "";
      if (!it.productSlug || !size) continue;
      lines.push({
        productSlug: it.productSlug,
        color: it.variant?.name || "black",
        size,
        gender: it.attributes?.gender ? String(it.attributes.gender) : "men",
        quantity: it.quantity,
      });
    }
    if (lines.length === 0) {
      setShareNotice("Add sized products before sharing this cart.");
      setTimeout(() => setShareNotice(""), 3000);
      return;
    }
    const url = buildShareableCartPath({
      code: discountCode,
      items: lines,
      origin: window.location.origin,
    });
    try {
      await navigator.clipboard.writeText(url);
      setShareNotice("Cart link copied — send it to reopen this cart.");
    } catch {
      setShareNotice(url);
    }
    setTimeout(() => setShareNotice(""), 4000);
  };

  if (isLoading || shareImporting) {
    return (
      <div className="flex min-h-[30vh] items-center justify-center py-12">
        <LogoLoader
          size="md"
          label={shareImporting ? "Opening shared cart" : "Loading cart"}
        />
      </div>
    );
  }
  if (!items.length) {
    return (
      <div className="space-y-4 text-neutral-900">
        {discountCode ? (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4">
            <p className="text-sm font-semibold text-emerald-900">
              Discount &quot;{discountCode}&quot; is ready in your cart
            </p>
            <p className="mt-1 text-sm text-emerald-800/80">
              Add products and it will apply automatically at checkout.
            </p>
          </div>
        ) : null}
        {message ? (
          <div className="rounded-md border border-red-200 bg-white p-2 text-sm text-red-700">
            {message}
          </div>
        ) : null}
        <p>Your cart is empty.</p>
        <Link
          href="/products"
          className="inline-flex rounded-[2px] bg-black px-5 py-2.5 text-sm font-medium text-white hover:bg-neutral-800"
        >
          Shop footwear
        </Link>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 lg:gap-8 lg:grid-cols-3">
      <div className="lg:col-span-2 space-y-4">
        {items.map((it, idx) => (
          <div 
            key={it.id} 
            className="flex flex-col lg:flex-row lg:items-center lg:justify-between rounded-xl ring-1 ring-black/10 p-3 lg:p-4 gap-3 lg:gap-0 bg-white"
          >
            <Link 
              href={
                it.productSlug
                  ? `/products/${it.productSlug}?primary=${encodeURIComponent(it.variant?.name || '')}${it.attributes?.size ? `&size=${it.attributes.size}` : ''}${it.attributes?.color ? `&secondary=${encodeURIComponent(it.attributes.color)}` : ''}`
                  : "/products"
              } 
              className="flex items-start gap-3 lg:gap-4 min-w-0 hover:opacity-80 transition-opacity cursor-pointer flex-1 lg:flex-auto"
            >
              <div className="relative h-14 w-14 lg:h-16 lg:w-16 overflow-hidden rounded-[2px] ring-1 ring-black/5 flex-shrink-0">
                {it.image ? (
                  <Image src={it.image} alt={it.productName || it.variant?.name || "Item"} fill className="object-cover" />
                ) : (
                  <div className="h-full w-full bg-black/5" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm lg:text-base font-medium text-neutral-900">{it.productName || it.variant?.name || "Item"}</div>
                <div className="mt-1 flex flex-wrap items-center gap-1 lg:gap-2 text-xs text-neutral-700">
                  {resolveIsPreOrder({
                    isPreOrder: it.isPreOrder,
                    productSlug: it.productSlug,
                  }) && (
                    <span className="rounded-full bg-neutral-900 px-2 py-0.5 font-semibold text-white">
                      Pre-order
                    </span>
                  )}
                  {it.variant?.name && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-black/5 px-2 py-0.5 capitalize">
                      {it.productSlug !== "antioxidant-trail-mix" &&
                        !isCelticMistSlug(it.productSlug) &&
                        it.productSlug !== "tpu-90a-filament" &&
                        it.productSlug !== STL_FILES_SLUG && (
                        <span
                          className="inline-block h-3 w-3 rounded-full ring-1 ring-black/10"
                          style={{ backgroundColor: it.variant.name }}
                        />
                      )}
                      {it.productSlug === "antioxidant-trail-mix"
                        ? trailMixFlavorLabel(it.variant.name)
                        : isCelticMistSlug(it.productSlug)
                          ? (getCelticMistProduct(it.productSlug)?.noteLabel ?? it.variant.name)
                          : it.variant.name}
                    </span>
                  )}
                  {it.attributes?.size !== undefined &&
                    it.productSlug !== "antioxidant-trail-mix" && (
                    <span className="rounded-full bg-black/5 px-2 py-0.5">
                      {it.productSlug === "tpu-90a-filament"
                        ? "1kg spool"
                        : it.productSlug === STL_FILES_SLUG
                        ? "Digital file"
                        : isCelticMistSlug(it.productSlug)
                        ? String(it.attributes.size)
                        : footwearSizeDisplayLabel(
                            String(it.attributes.size),
                            it.attributes?.gender ? String(it.attributes.gender) : undefined
                          )}
                    </span>
                  )}
                  {it.attributes?.color && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-black/5 px-2 py-0.5 capitalize">
                      <span className="inline-block h-3 w-3 rounded-full ring-1 ring-black/10" style={{ backgroundColor: String(it.attributes.color) }} />
                      {String(it.attributes.color)}
                    </span>
                  )}
                  {it.studentName && (
                    <span className="rounded-full bg-black/5 px-2 py-0.5">
                      Student: {it.studentName}
                    </span>
                  )}
                  {it.attributes?.fulfillment && (
                    <span className="rounded-full bg-black/5 px-2 py-0.5 capitalize">
                      {it.attributes.fulfillment === "pickup" ? "Pickup" : "Shipping"}
                    </span>
                  )}
                </div>
              </div>
            </Link>
            <div className="flex items-center justify-between lg:justify-start gap-2 lg:gap-4 w-full lg:w-auto mt-2 lg:mt-0">
              <div className="flex items-center gap-0 flex-1 lg:flex-none">
                <button
                  onClick={() => it.quantity === 1 ? remove(it.id) : updateQuantity(it.id, it.quantity - 1)}
                  className={`h-8 w-8 rounded-l-[2px] border border-black/10 border-r-0 bg-white transition-colors flex items-center justify-center ${
                    it.quantity === 1
                      ? "text-red-600 hover:text-red-700 hover:bg-red-50 active:bg-red-100"
                      : "text-neutral-600 hover:bg-neutral-50 active:bg-neutral-100"
                  }`}
                  aria-label={it.quantity === 1 ? `Remove ${it.productName || it.variant?.name || "item"} from cart` : "Decrease quantity"}
                >
                  {it.quantity === 1 ? (
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
                    </svg>
                  ) : (
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 12h-15" />
                    </svg>
                  )}
                </button>
                <input
                  type="number"
                  min={1}
                  max={99}
                  value={it.quantity}
                  onChange={(e) => {
                    const value = e.target.value;
                    if (value === '' || isNaN(Number(value))) return;
                    updateQuantity(it.id, Number(value));
                  }}
                  className="h-8 w-10 border-y border-black/10 px-1 py-0 text-sm font-medium text-neutral-900 bg-white text-center focus:outline-none focus:ring-1 focus:ring-black/20 focus:z-10 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                  aria-label={`Quantity for ${it.productName || it.variant?.name || "item"}`}
                />
                <button
                  onClick={() => updateQuantity(it.id, it.quantity + 1)}
                  disabled={it.quantity >= 99}
                  className="h-8 w-8 rounded-r-[2px] border border-black/10 border-l-0 bg-white hover:bg-neutral-50 active:bg-neutral-100 text-neutral-600 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-white transition-colors flex items-center justify-center"
                  aria-label="Increase quantity"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                  </svg>
                </button>
              </div>
              <div className="flex items-center gap-2 lg:gap-4 flex-1 lg:flex-none justify-end min-w-0 lg:min-w-[5rem]">
                {(() => {
                  const baseLine = getBaseUnitPriceCents(it) * it.quantity;
                  const unit = unitPriceForItem(it, pricingCode);
                  let discountedLine = unit * it.quantity;
                  if (idx === freeItemLineIndex && oneItemFreeOff > 0) {
                    discountedLine = Math.max(0, discountedLine - unit);
                  }
                  if (idx === tonight10LineIndex && tonight10Off > 0) {
                    discountedLine = Math.max(0, discountedLine - tonight10Off);
                  }
                  if (winterTarget && idx === winterTarget.index) {
                    discountedLine = Math.max(0, discountedLine - winterTarget.savingsCents);
                  }
                  const size =
                    it.attributes?.size != null ? String(it.attributes.size) : undefined;
                  const offer = getApparelSizeOffer(it.productSlug, size, it.variant?.name);
                  const compareLine = offer ? offer.compareAtCents * it.quantity : null;
                  const strikeLine =
                    compareLine != null && compareLine > discountedLine && discountedLine === baseLine
                      ? compareLine
                      : discountedLine < baseLine
                        ? baseLine
                        : null;
                  const hasLineDiscount = strikeLine != null;
                  return (
                    <div className="text-right flex-1 lg:flex-none">
                      {hasLineDiscount && (
                        <div className="text-xs text-neutral-500 line-through">
                          {formatCentsAsCurrency(strikeLine)}
                        </div>
                      )}
                      {offer && discountedLine === baseLine && offer.percentOff > 0 ? (
                        <div className="text-[11px] font-semibold uppercase tracking-wide text-emerald-700">
                          {offer.percentOff}% off
                        </div>
                      ) : null}
                      <div
                        className={`text-base font-semibold ${
                          hasLineDiscount ? "text-emerald-700" : "text-neutral-900"
                        }`}
                      >
                        {formatCentsAsCurrency(discountedLine)}
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>
          </div>
        ))}
        <ComplementaryRecs
          recs={cartRecs}
          heading="Goes with your cart"
          ctaLabel="Add"
        />
      </div>
      <div className="space-y-4">
        <div
          className="flex items-center justify-center gap-2 rounded-[2px] border border-[#BBF7D0] bg-[#ECFDF3] px-4 py-2.5"
          data-cart-shipping-notice=""
        >
          <svg className="h-4 w-4 flex-shrink-0 text-[#0B3D24]" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0H21M3.375 14.25V3.375c0-.621.504-1.125 1.125-1.125h9.75c.621 0 1.125.504 1.125 1.125v3.026M14.25 6.375h3.223c.398 0 .78.158 1.061.44l2.777 2.778a1.5 1.5 0 01.44 1.06V14.25m-8.25 0h8.25" />
          </svg>
          <span className="text-sm font-medium text-[#0B3D24]">
            {digitalOnlyCart
              ? "Digital download — no shipping"
              : "Free US shipping on all orders"}
            {!digitalOnlyCart && !creatorCodeActive && (
              <span className="font-normal text-[#0B3D24]">
                {" "}· International +{formatCentsAsCurrency(INTERNATIONAL_SHIPPING_CENTS)}
              </span>
            )}
            {!digitalOnlyCart && creatorCodeActive && internationalCentsRaw > 0 && (
              <span className="font-normal text-[#0B3D24]">
                {" "}· Creator order: international shipping waived
              </span>
            )}
          </span>
        </div>
        {needsShippingAddress && (
          <div className="rounded-xl border border-black/10 bg-white p-4">
            <AddressAutocomplete value={shipping} onChange={updateShipping} />
          </div>
        )}
        {hasPreOrderItems && (
          <div className="rounded-lg border border-black/10 bg-neutral-50 px-4 py-3 text-sm text-neutral-700">
            <span className="font-semibold text-neutral-900">Pre-order waitlist:</span>{" "}
            you pay now to reserve your spot. Pre-order items ship when we receive them — timing can range from a day to much longer.
          </div>
        )}
        <div className="rounded-xl border border-black/10 p-4 space-y-4 bg-white">
          <div>
            <label
              htmlFor="cart-discount-code"
              className="block text-sm font-medium text-neutral-700 mb-2"
            >
              Discount code
            </label>
            <div className="flex gap-2">
              <input
                id="cart-discount-code"
                type="text"
                value={inputValue}
                autoComplete="off"
                autoCapitalize="characters"
                onChange={(e) => {
                  setInputValue(e.target.value);
                  clearMessage();
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void applyDiscount();
                  }
                }}
                placeholder="FAM45"
                className="flex-1 rounded-md border border-black/10 px-3 py-3 text-base text-neutral-900 bg-white"
              />
              <button
                type="button"
                onClick={() => void applyDiscount()}
                disabled={validatingCreator}
                className="px-5 py-3 bg-black text-white rounded-md text-sm font-medium hover:bg-neutral-800 disabled:opacity-50"
              >
                {validatingCreator ? "…" : "Apply"}
              </button>
            </div>
            {message && (
              <div
                role="status"
                className={`mt-2 text-sm p-2 rounded-md ${
                  message.toLowerCase().includes("applied") ||
                  message.toLowerCase().includes("removed") ||
                  message.toLowerCase().includes("ready") ||
                  message.toLowerCase().includes("loaded") ||
                  message.toLowerCase().includes("save")
                    ? "text-green-700 border border-green-200 bg-emerald-50"
                    : "text-red-700 border border-red-200 bg-white"
                }`}
              >
                {message}
              </div>
            )}
            {winterPairApplies && winterOff > 0 && (
              <div className="mt-2 text-sm font-medium text-[#0b3d1f] bg-[#e8f5ec] p-2 rounded-[2px] border border-[#26a83e]/35">
                Winter pair · you save {formatCentsAsCurrency(winterOff)}.
              </div>
            )}
            {celticMistBogoOff > 0 && (
              <div className="mt-2 text-sm font-medium text-[#111111] bg-neutral-100 p-2 rounded-[2px] border border-black/10">
                Celtic Mist BOGO · you save {formatCentsAsCurrency(celticMistBogoOff)}.
              </div>
            )}
            {discountCode && (
              <div className="mt-2 text-sm font-medium text-[#0b3d1f] flex justify-between items-center gap-3 bg-[#e8f5ec] p-2 rounded-[2px] border border-[#26a83e]/35">
                <span>
                  {creatorCodeActive
                    ? `Creator code "${discountCode}" — slides at ${formatCentsAsCurrency(CREATOR_DEPOSIT_CENTS)}`
                    : `"${discountCode}" applied`}
                  {discountSavings > 0
                    ? ` · save ${formatCentsAsCurrency(discountSavings)}`
                    : ""}
                </span>
                <button
                  type="button"
                  onClick={clearDiscount}
                  className="text-sm underline shrink-0 text-[#0b3d1f]"
                >
                  Remove
                </button>
              </div>
            )}
          </div>
          <div className="space-y-2 pt-2 border-t border-black/10 text-sm">
            {discountSavings > 0 && (
              <div className="flex items-center justify-between text-[#0b3d1f]">
                <div>Discount</div>
                <div className="font-medium">−{formatCentsAsCurrency(discountSavings)}</div>
              </div>
            )}
            <div className="flex items-center justify-between">
              <div className="text-neutral-700">Subtotal</div>
              <div
                className={`font-medium ${
                  discountSavings > 0 ? "text-[#0b3d1f]" : "text-neutral-900"
                }`}
              >
                {formatCentsAsCurrency(subtotal)}
              </div>
            </div>
            {!digitalOnlyCart && (
              <div className="flex items-center justify-between">
                <div className="text-neutral-700">Shipping</div>
                {internationalCents > 0 ? (
                  <div className="font-medium text-neutral-900">
                    {formatCentsAsCurrency(internationalCents)}
                  </div>
                ) : needsShippingAddress && !shipping ? (
                  <div className="text-neutral-500">Enter address</div>
                ) : (
                  <div className="font-medium text-emerald-700">Free</div>
                )}
              </div>
            )}
            {insuranceEnabled && (
              <div className="flex items-center justify-between">
                <div className="text-neutral-700">Insurance</div>
                <div className="font-medium text-neutral-900">
                  {formatCentsAsCurrency(insuranceCents)}
                </div>
              </div>
            )}
            <div className="flex items-center justify-between pt-2 border-t border-black/10">
              <div className="text-base font-semibold text-neutral-900">Total</div>
              <div className="text-lg font-bold text-neutral-900">
                {formatCentsAsCurrency(orderTotal)}
              </div>
            </div>
          </div>
        </div>
        {canOfferShippingInsurance && (
          <label className="flex items-start gap-3 rounded-xl border border-black/10 bg-white px-4 py-3 cursor-pointer">
            <input
              type="checkbox"
              className="mt-1 h-4 w-4"
              checked={shippingInsurance}
              onChange={(e) => toggleShippingInsurance(e.target.checked)}
            />
            <span className="min-w-0">
              <span className="block text-sm font-medium text-neutral-900">
                Shipping insurance ·{" "}
                {formatCentsAsCurrency(
                  getShippingInsuranceCents(items) || SHIPPING_INSURANCE_CENTS_PER_ITEM
                )}
              </span>
              <span className="mt-0.5 block text-xs text-neutral-600">
                {SHIPPING_INSURANCE_DESCRIPTION}
              </span>
            </span>
          </label>
        )}
        <button
          type="button"
          disabled={stripeBusy || isNanoCheckingOut || !shippingReady}
          className="cart-pay-button w-full rounded-[2px] bg-black text-white px-6 py-4 text-base font-semibold tracking-tight hover:bg-neutral-800 disabled:opacity-50 disabled:cursor-not-allowed"
          aria-label="Pay"
          onClick={() => startStripeCheckout("card")}
        >
          {isCardCheckingOut
            ? "Processing…"
            : orderTotal === 0
              ? "Complete free order"
              : `Pay ${formatCentsAsCurrency(orderTotal)}`}
        </button>
        <p className="text-center text-xs text-neutral-500 -mt-1">
          {!shippingReady
            ? "Enter a shipping address to pay"
            : "Card · Apple Pay · Google Pay"}
        </p>
        {orderTotal >= 50 && !isInternational ? (
          <button
            type="button"
            disabled={stripeBusy || isNanoCheckingOut || !shippingReady}
            className="mx-auto block text-sm text-neutral-500 underline underline-offset-2 hover:text-neutral-800 disabled:opacity-50 disabled:cursor-not-allowed"
            aria-label="Pay with bank transfer"
            onClick={() => startStripeCheckout("ach")}
          >
            {isCheckingOut ? "Processing…" : "Pay with bank transfer instead"}
          </button>
        ) : null}
        <button
          type="button"
          onClick={() => void copyShareableCartLink()}
          className="mx-auto block text-sm text-neutral-500 underline underline-offset-2 hover:text-neutral-800"
        >
          Copy cart link
        </button>
        {shareNotice ? (
          <p className="text-center text-xs text-neutral-600 break-all">{shareNotice}</p>
        ) : null}

        <div className="relative flex items-center gap-2">
          <div className="flex-1 border-t border-black/10" />
          <span className="text-xs text-neutral-400 uppercase tracking-wide">or</span>
          <div className="flex-1 border-t border-black/10" />
        </div>
        <button
          type="button"
          disabled={stripeBusy || isNanoCheckingOut || orderTotal <= 0 || !shippingReady}
          className="cart-pay-button w-full rounded-[2px] bg-neutral-900 text-white px-6 py-3 text-sm font-medium hover:bg-black disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          aria-label="Pay with Nano cryptocurrency"
          onClick={async () => {
            if (isNanoCheckingOut) return;
            if (!shippingReady) {
              setMessage("Enter a shipping address to continue.");
              return;
            }
            setIsNanoCheckingOut(true);
            setMessage("");
            try {
              trackCheckoutStarted({ method: "nano" });
              const checkoutItems = buildCheckoutItems();

              const response = await fetch("/api/checkout/nano", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  items: checkoutItems,
                  discountCode: discountCode || "",
                  shippingInsurance: insuranceEnabled,
                  shipping: shippingPayload,
                  winterPair: creatorCodeActive ? false : winterPair,
                  ...trybeAttributionPayload(),
                  ...analyticsAttributionPayload(),
                }),
              });

              if (!response.ok) {
                const rawText = await response.text();
                let errorData: { error?: string } = {};
                try {
                  errorData = JSON.parse(rawText);
                } catch {
                  /* ignore */
                }
                throw new Error(errorData.error || rawText || "Unknown error");
              }

              const { orderId } = await response.json();
              window.location.href = `/checkout/nano?orderId=${orderId}`;
            } catch (error) {
              console.error("Nano checkout failed:", error);
              setIsNanoCheckingOut(false);
              setMessage(
                error instanceof Error && error.message
                  ? error.message
                  : "Nano checkout failed. Please try again."
              );
            }
          }}
        >
          <svg viewBox="0 0 1080 1080" className="h-5 w-5 flex-shrink-0" aria-hidden="true">
            <circle cx="540" cy="540" r="540" fill="#ffffff" />
            <path
              d="M792.9,881h-52.5L541.1,570.6L338.8,881h-52.1l226.8-351.7L306.9,206.2h53.5L542,490.4l185.4-284.2h50.2L568.8,528.4L792.9,881z"
              fill="#0b0b0d"
            />
            <path
              d="M336.5,508.7h408.3v38.4H336.5V508.7zM336.5,623.9h408.3v38.4H336.5V623.9z"
              fill="#0b0b0d"
            />
          </svg>
          {isNanoCheckingOut
            ? "Processing…"
            : orderTotal <= 0
              ? "Nano unavailable on free orders"
              : "Pay with Nano (3% off)"}
        </button>
      </div>
    </div>
  );
}


