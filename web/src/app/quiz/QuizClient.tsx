"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { apparelPriceCentsForSelection, getApparelItem } from "@/lib/apparel";
import { footwearColorLabel } from "@/lib/footwearColors";
import {
  KIDS_US_SIZES,
  MENS_US_SIZES,
  sizesForFootwearProduct,
  type FootwearGender,
} from "@/lib/footwearSizing";
import { formatCentsAsCurrency } from "@/lib/money";
import {
  QUIZ_FOOTWEAR_SLUGS,
  QUIZ_PRODUCT_MATCH_BLURBS,
  QUIZ_QUESTIONS,
  type QuizAnswers,
  type QuizFootwearSlug,
  type QuizProfileId,
} from "@/lib/quiz";
import {
  clearQuizSession,
  loadQuizSession,
  saveQuizSession,
} from "@/lib/quizSession";

type QuizResultProfile = {
  id: QuizProfileId;
  title: string;
  summary: string;
  why: string;
};

type QuizProduct = {
  id: string;
  slug: string;
  name: string;
  description: string;
  priceCents: number;
  currency: string;
  thumbnail: string;
  primaryColors: string[];
  sizes: string[];
  variants: Array<{
    id: string;
    color: string;
    stock: number;
    sku: string;
    priceCents: number | null;
  }>;
};

type CartItem = {
  id: string;
  productName?: string;
  image?: string;
  variantId: string;
  quantity: number;
  priceCents: number;
  variant: { name: string };
  attributes?: { color?: string; size?: string; gender?: string };
  productSlug?: string;
};

type CartData = {
  items: CartItem[];
  discountCode?: string | null;
  shippingInsurance?: boolean;
};

function loadCart(): CartData {
  try {
    const raw = localStorage.getItem("cart");
    if (!raw) return { items: [], discountCode: null, shippingInsurance: false };
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return { items: parsed, discountCode: null, shippingInsurance: false };
    return {
      items: Array.isArray(parsed.items) ? parsed.items : [],
      discountCode: parsed.discountCode ?? null,
      shippingInsurance: Boolean(parsed.shippingInsurance),
    };
  } catch {
    return { items: [], discountCode: null, shippingInsurance: false };
  }
}

function saveCart(cart: CartData) {
  localStorage.setItem("cart", JSON.stringify(cart));
  window.dispatchEvent(new Event("cartUpdated"));
}

function colorLabel(color: string) {
  return footwearColorLabel(color);
}

function matchBlurb(slug: string): string | null {
  if ((QUIZ_FOOTWEAR_SLUGS as readonly string[]).includes(slug)) {
    return QUIZ_PRODUCT_MATCH_BLURBS[slug as QuizFootwearSlug];
  }
  return null;
}

function defaultSizeForProduct(
  slug: string,
  sizes: string[],
  gender: FootwearGender
): string {
  if (getApparelItem(slug) && sizes.includes("M")) return "M";
  if (gender === "kids") {
    return sizes.includes("4") ? "4" : sizes[0] || KIDS_US_SIZES[3];
  }
  // Prefer a mid-range men's size when available
  if (sizes.includes("9")) return "9";
  if (sizes.includes("10")) return "10";
  const preferred = sizesForFootwearProduct(slug, gender);
  for (const size of preferred) {
    if (sizes.includes(size)) return size;
  }
  return sizes[0] || MENS_US_SIZES[3];
}

function sizeOptionsForProduct(
  product: QuizProduct,
  gender: FootwearGender
): string[] {
  if (getApparelItem(product.slug)) {
    return product.sizes.length > 0 ? product.sizes : ["S", "M", "L", "XL"];
  }
  const preferred = [...sizesForFootwearProduct(product.slug, gender)];
  if (preferred.length > 0) return preferred;
  return product.sizes.length > 0 ? product.sizes : [...MENS_US_SIZES];
}

function inStockVariants(product: QuizProduct) {
  return product.variants.filter((v) => v.stock > 0);
}

export default function QuizClient() {
  const [ready, setReady] = useState(false);
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<QuizAnswers>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [profile, setProfile] = useState<QuizResultProfile | null>(null);
  const [recommendedSlugs, setRecommendedSlugs] = useState<string[]>([]);
  const [products, setProducts] = useState<QuizProduct[]>([]);
  const [productsLoading, setProductsLoading] = useState(false);
  const [productsError, setProductsError] = useState<string | null>(null);
  const [selections, setSelections] = useState<
    Record<string, { color: string; size: string }>
  >({});
  const [addingSlug, setAddingSlug] = useState<string | null>(null);
  const [addedSlugs, setAddedSlugs] = useState<Record<string, boolean>>({});
  const [addingAll, setAddingAll] = useState(false);

  const totalSteps = QUIZ_QUESTIONS.length;
  const question = QUIZ_QUESTIONS[step];
  const progress = profile ? 100 : Math.round(((step + 1) / totalSteps) * 100);
  const selectedForStep = question ? answers[question.id] : undefined;
  const isLastQuestion = step === totalSteps - 1;
  const cartGender: FootwearGender =
    answers.shopper === "kids" || profile?.id === "kids" ? "kids" : "men";

  const persistResults = useCallback(
    (next: {
      answers: QuizAnswers;
      profile: QuizResultProfile;
      recommendedSlugs: string[];
      selections?: Record<string, { color: string; size: string }>;
      addedSlugs?: Record<string, boolean>;
    }) => {
      saveQuizSession({
        answers: next.answers,
        profile: next.profile,
        recommendedSlugs: next.recommendedSlugs,
        selections: next.selections,
        addedSlugs: next.addedSlugs,
      });
    },
    []
  );

  const loadProducts = useCallback(
    async (
      slugs: string[],
      gender: FootwearGender,
      options?: { preserveSelections?: Record<string, { color: string; size: string }> }
    ) => {
      if (slugs.length === 0) {
        setProducts([]);
        return;
      }
      setProductsLoading(true);
      setProductsError(null);
      try {
        const res = await fetch(
          `/api/quiz/products?slugs=${encodeURIComponent(slugs.join(","))}`
        );
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error || "Could not load recommended products");
        }
        const data = await res.json();
        const list = (data.products ?? []) as QuizProduct[];
        setProducts(list);

        const preserved = options?.preserveSelections;
        const nextSelections: Record<string, { color: string; size: string }> = {};
        for (const product of list) {
          const stocked = inStockVariants(product);
          const saved = preserved?.[product.slug];
          const color =
            (saved?.color && stocked.some((v) => v.color === saved.color)
              ? saved.color
              : null) ||
            stocked[0]?.color ||
            product.primaryColors[0] ||
            product.variants[0]?.color ||
            "black";
          const sizeChoices = sizeOptionsForProduct(product, gender);
          nextSelections[product.slug] = {
            color,
            size:
              (saved?.size && sizeChoices.includes(saved.size) ? saved.size : null) ||
              defaultSizeForProduct(product.slug, sizeChoices, gender),
          };
        }
        setSelections(nextSelections);
      } catch (err) {
        setProductsError(
          err instanceof Error ? err.message : "Could not load products"
        );
      } finally {
        setProductsLoading(false);
      }
    },
    []
  );

  // Restore completed quiz results after navigating away (e.g. product → back).
  useEffect(() => {
    const saved = loadQuizSession();
    if (saved) {
      setAnswers(saved.answers);
      setProfile(saved.profile);
      setRecommendedSlugs(saved.recommendedSlugs);
      if (saved.selections) setSelections(saved.selections);
      if (saved.addedSlugs) setAddedSlugs(saved.addedSlugs);
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready || recommendedSlugs.length === 0) return;
    const saved = loadQuizSession();
    const gender: FootwearGender =
      answers.shopper === "kids" || profile?.id === "kids" ? "kids" : "men";
    void loadProducts(recommendedSlugs, gender, {
      preserveSelections: saved?.selections,
    });
  }, [ready, recommendedSlugs, answers.shopper, profile?.id, loadProducts]);

  // Keep session in sync when shopper adjusts color/size or adds items.
  useEffect(() => {
    if (!ready || !profile || recommendedSlugs.length === 0) return;
    persistResults({
      answers,
      profile,
      recommendedSlugs,
      selections,
      addedSlugs,
    });
  }, [
    ready,
    answers,
    profile,
    recommendedSlugs,
    selections,
    addedSlugs,
    persistResults,
  ]);

  function pickOption(optionId: string) {
    if (!question) return;
    setAnswers((prev) => ({ ...prev, [question.id]: optionId }));
    setSubmitError(null);
  }

  async function submitQuiz(finalAnswers: QuizAnswers) {
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await fetch("/api/quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers: finalAnswers }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Could not finish the quiz");
      }
      const nextProfile = data.profile as QuizResultProfile;
      const nextSlugs = (data.recommendedSlugs ?? []) as string[];
      setAnswers(finalAnswers);
      setProfile(nextProfile);
      setRecommendedSlugs(nextSlugs);
      setAddedSlugs({});
      persistResults({
        answers: finalAnswers,
        profile: nextProfile,
        recommendedSlugs: nextSlugs,
        selections: {},
        addedSlugs: {},
      });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Could not finish the quiz");
    } finally {
      setSubmitting(false);
    }
  }

  async function goNext() {
    if (!question || !selectedForStep) return;
    if (isLastQuestion) {
      await submitQuiz({ ...answers, [question.id]: selectedForStep });
      return;
    }
    setStep((s) => Math.min(s + 1, totalSteps - 1));
  }

  function goBack() {
    if (profile) {
      clearQuizSession();
      setProfile(null);
      setRecommendedSlugs([]);
      setProducts([]);
      setAddedSlugs({});
      setSelections({});
      setStep(totalSteps - 1);
      return;
    }
    setStep((s) => Math.max(s - 1, 0));
  }

  function restart() {
    clearQuizSession();
    setStep(0);
    setAnswers({});
    setProfile(null);
    setRecommendedSlugs([]);
    setProducts([]);
    setSubmitError(null);
    setAddedSlugs({});
    setSelections({});
  }

  function addProductToCart(product: QuizProduct): boolean {
    const stocked = inStockVariants(product);
    if (stocked.length === 0) return false;

    const selection = selections[product.slug];
    const color =
      selection?.color && stocked.some((v) => v.color === selection.color)
        ? selection.color
        : stocked[0].color;
    const variant = stocked.find((v) => v.color === color) ?? stocked[0];
    const sizeChoices = sizeOptionsForProduct(product, cartGender);
    const size =
      selection?.size || defaultSizeForProduct(product.slug, sizeChoices, cartGender);
    const apparelItem = getApparelItem(product.slug);
    const priceCents = apparelItem
      ? apparelPriceCentsForSelection(apparelItem, { size, color })
      : variant.priceCents ?? product.priceCents;
    const gender = cartGender;

    const cart = loadCart();
    const existingIndex = cart.items.findIndex(
      (item) =>
        item.variantId === variant.id &&
        item.attributes?.size === size &&
        item.attributes?.gender === gender &&
        !item.attributes?.color
    );

    if (existingIndex >= 0) {
      cart.items[existingIndex] = {
        ...cart.items[existingIndex],
        quantity: cart.items[existingIndex].quantity + 1,
        priceCents,
        image: product.thumbnail,
      };
    } else {
      cart.items.push({
        id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
        productName: product.name,
        image: product.thumbnail,
        variantId: variant.id,
        quantity: 1,
        priceCents,
        variant: { name: color },
        attributes: { size, gender },
        productSlug: product.slug,
      });
    }

    saveCart(cart);
    return true;
  }

  async function handleAddOne(product: QuizProduct) {
    setAddingSlug(product.slug);
    try {
      const ok = addProductToCart(product);
      if (ok) {
        setAddedSlugs((prev) => ({ ...prev, [product.slug]: true }));
      }
    } finally {
      window.setTimeout(() => setAddingSlug(null), 400);
    }
  }

  async function handleAddAll() {
    setAddingAll(true);
    try {
      const nextAdded = { ...addedSlugs };
      for (const product of products) {
        if (inStockVariants(product).length === 0) continue;
        if (addProductToCart(product)) {
          nextAdded[product.slug] = true;
        }
      }
      setAddedSlugs(nextAdded);
    } finally {
      setAddingAll(false);
    }
  }

  const canAddAny = useMemo(
    () => products.some((p) => inStockVariants(p).length > 0),
    [products]
  );

  if (!ready) {
    return (
      <div className="max-w-2xl mx-auto py-10 text-center text-[#374151]">
        Loading…
      </div>
    );
  }

  if (profile) {
    return (
      <div className="space-y-10 fade-in-up">
        <div className="max-w-2xl">
          <p className="uppercase tracking-[0.28em] text-xs text-[#374151] mb-3">
            Your results
          </p>
          <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-neutral-900">
            {profile.title}
          </h2>
          <p className="mt-4 text-lg text-neutral-700 leading-relaxed">{profile.summary}</p>
          <p className="mt-3 text-sm text-[#374151] leading-relaxed">{profile.why}</p>
          <p className="mt-6 rounded-[2px] bg-neutral-900 text-white px-5 py-4 text-sm sm:text-base leading-relaxed">
            These matches are pulled from the current Voronyz footwear lineup. Open a
            product for the full studio gallery, or add a pair with color and size below.
          </p>
        </div>

        {productsLoading ? (
          <p className="text-[#374151]">Loading your matches…</p>
        ) : null}
        {productsError ? (
          <p className="rounded-[2px] bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-200">
            {productsError}
          </p>
        ) : null}

        <div className="grid gap-6 md:grid-cols-2">
          {products.map((product, index) => {
            const stocked = inStockVariants(product);
            const soldOut = stocked.length === 0;
            const selection = selections[product.slug];
            const added = Boolean(addedSlugs[product.slug]);
            const blurb = matchBlurb(product.slug);
            const sizeChoices = sizeOptionsForProduct(product, cartGender);
            const href = `/products/${product.slug}`;

            return (
              <article
                key={product.id}
                className="group overflow-hidden rounded-[2px] ring-1 ring-black/10 bg-white transition hover:ring-black/20"
                style={{ animationDelay: `${index * 80}ms` }}
              >
                <Link
                  href={href}
                  prefetch
                  className="block relative aspect-[4/3] bg-neutral-50"
                >
                  <Image
                    src={product.thumbnail}
                    alt={product.name}
                    fill
                    priority={index === 0}
                    className="object-contain p-4 sm:p-6 transition duration-500 group-hover:scale-[1.02]"
                    sizes="(max-width: 768px) 100vw, 50vw"
                  />
                </Link>
                <div className="p-5 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="text-lg font-semibold text-neutral-900">
                        <Link href={href} prefetch className="hover:underline">
                          {product.name}
                        </Link>
                      </h3>
                      <p className="mt-1 text-sm text-[#374151] line-clamp-2">
                        {blurb || product.description}
                      </p>
                    </div>
                    <p className="shrink-0 text-base font-semibold tabular-nums text-neutral-900">
                      {formatCentsAsCurrency(product.priceCents, product.currency)}
                    </p>
                  </div>

                  {!soldOut ? (
                    <div className="grid grid-cols-2 gap-3">
                      <label className="text-xs text-[#374151] space-y-1">
                        <span className="block uppercase tracking-wider">Color</span>
                        <select
                          className="w-full rounded-[2px] border border-black/10 bg-white px-3 py-2 text-sm text-neutral-900"
                          value={selection?.color ?? stocked[0]?.color}
                          onChange={(e) =>
                            setSelections((prev) => ({
                              ...prev,
                              [product.slug]: {
                                color: e.target.value,
                                size:
                                  prev[product.slug]?.size ||
                                  defaultSizeForProduct(
                                    product.slug,
                                    sizeChoices,
                                    cartGender
                                  ),
                              },
                            }))
                          }
                        >
                          {stocked.map((v) => (
                            <option key={v.id} value={v.color}>
                              {colorLabel(v.color)}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="text-xs text-[#374151] space-y-1">
                        <span className="block uppercase tracking-wider">
                          {cartGender === "kids" ? "Kids' size" : "Size"}
                        </span>
                        <select
                          className="w-full rounded-[2px] border border-black/10 bg-white px-3 py-2 text-sm text-neutral-900"
                          value={
                            selection?.size ||
                            defaultSizeForProduct(product.slug, sizeChoices, cartGender)
                          }
                          onChange={(e) =>
                            setSelections((prev) => ({
                              ...prev,
                              [product.slug]: {
                                color:
                                  prev[product.slug]?.color ||
                                  stocked[0]?.color ||
                                  "black",
                                size: e.target.value,
                              },
                            }))
                          }
                        >
                          {sizeChoices.map((size) => (
                            <option key={size} value={size}>
                              {size}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                  ) : (
                    <p className="text-sm text-[#374151]">Currently unavailable</p>
                  )}

                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      disabled={soldOut || addingSlug === product.slug}
                      onClick={() => handleAddOne(product)}
                      className="flex-1 !rounded-[2px]"
                    >
                      {added
                        ? "Added ✓"
                        : addingSlug === product.slug
                          ? "Adding…"
                          : "Add to cart"}
                    </Button>
                    <Link
                      href={href}
                      prefetch
                      className="inline-flex items-center justify-center rounded-[2px] ring-1 ring-black/10 px-5 py-3 text-sm font-medium hover:bg-black/5"
                    >
                      View product
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row flex-wrap gap-3 pt-2">
          <Button
            type="button"
            size="lg"
            disabled={!canAddAny || addingAll}
            onClick={handleAddAll}
            className="text-white !rounded-[2px] disabled:opacity-100 disabled:bg-[#262626]"
          >
            {addingAll ? "Adding…" : "Add these products to cart"}
          </Button>
          <Link
            href="/cart"
            className="inline-flex items-center justify-center rounded-[2px] bg-neutral-900 text-white px-6 py-3.5 text-base font-medium hover:bg-neutral-800"
          >
            View cart
          </Link>
          <Button
            type="button"
            variant="secondary"
            size="lg"
            onClick={restart}
            className="!rounded-[2px]"
          >
            Retake quiz
          </Button>
          <button
            type="button"
            onClick={goBack}
            className="text-sm text-[#374151] hover:text-neutral-800 underline-offset-4 hover:underline px-2"
          >
            Back to last question
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-8">
        <div className="flex items-center justify-between text-xs uppercase tracking-[0.2em] text-[#374151] mb-2">
          <span>
            Question {step + 1} of {totalSteps}
          </span>
          <span>{progress}%</span>
        </div>
        <div className="h-1.5 rounded-full bg-neutral-200 overflow-hidden">
          <div
            className="h-full rounded-full bg-neutral-900 transition-all duration-500 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {question ? (
        <div key={question.id} className="space-y-6 fade-in-up">
          <div>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-neutral-900">
              {question.prompt}
            </h2>
            {question.helper ? (
              <p className="mt-2 text-[#374151]">{question.helper}</p>
            ) : null}
          </div>

          <div className="grid gap-3" role="radiogroup" aria-label={question.prompt}>
            {question.options.map((option) => {
              const selected = selectedForStep === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => pickOption(option.id)}
                  className={`text-left rounded-[2px] px-5 py-4 transition ring-1 ${
                    selected
                      ? "bg-neutral-900 text-white ring-neutral-900 shadow-lg scale-[1.01]"
                      : "bg-white text-neutral-900 ring-black/10 hover:ring-black/25 hover:bg-neutral-50"
                  }`}
                >
                  <span className="block font-medium">{option.label}</span>
                  {option.hint ? (
                    <span
                      className={`block mt-1 text-sm ${
                        selected ? "text-white/70" : "text-[#374151]"
                      }`}
                    >
                      {option.hint}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          {submitError ? (
            <p className="rounded-[2px] bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-200">
              {submitError}
            </p>
          ) : null}

          <div className="flex items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={goBack}
              disabled={step === 0 || submitting}
              className="text-sm text-[#374151] hover:text-neutral-800 disabled:opacity-40"
            >
              Back
            </button>
            <Button
              type="button"
              size="lg"
              disabled={!selectedForStep || submitting}
              onClick={goNext}
              className="!rounded-[2px]"
            >
              {submitting
                ? "Getting your matches…"
                : isLastQuestion
                  ? "See my results"
                  : "Next"}
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
