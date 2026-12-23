"use client";

import Script from "next/script";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Star } from "lucide-react";

const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() ?? "";

type TurnstileApi = {
  render: (el: HTMLElement, options: Record<string, unknown>) => string;
  reset: (widgetId: string) => void;
  remove: (widgetId: string) => void;
};

type PublicReview = {
  id: string;
  name: string;
  rating: number;
  body: string;
  createdAt: string;
};

type ReviewsPayload = {
  reviews: PublicReview[];
  stats: { count: number; average: number | null };
  googleReviewsUrl: string | null;
};

function getTurnstile(): TurnstileApi | undefined {
  return (window as unknown as { turnstile?: TurnstileApi }).turnstile;
}

function formatReviewDate(iso: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(iso));
}

function StarRow({
  rating,
  tone,
}: {
  rating: number;
  tone: "light" | "dark";
}) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((value) => (
        <Star
          key={value}
          className={`h-3.5 w-3.5 ${
            value <= rating
              ? tone === "dark"
                ? "fill-white text-white"
                : "fill-neutral-900 text-neutral-900"
              : tone === "dark"
                ? "text-neutral-600"
                : "text-neutral-300"
          }`}
        />
      ))}
    </span>
  );
}

export default function CustomerReviewsSection({
  tone = "light",
  className = "",
}: {
  tone?: "light" | "dark";
  className?: string;
}) {
  const dark = tone === "dark";
  const [payload, setPayload] = useState<ReviewsPayload | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [rating, setRating] = useState(0);
  const [body, setBody] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [turnstileToken, setTurnstileToken] = useState("");
  const formStartedAtRef = useRef(Date.now() - 5000);
  const turnstileRef = useRef<HTMLDivElement>(null);
  const turnstileWidgetIdRef = useRef<string | null>(null);

  const renderTurnstile = useCallback(() => {
    const turnstile = getTurnstile();
    if (!TURNSTILE_SITE_KEY || !turnstileRef.current || !turnstile) return;
    if (turnstileWidgetIdRef.current) {
      try {
        turnstile.remove(turnstileWidgetIdRef.current);
      } catch {
        /* ignore */
      }
      turnstileWidgetIdRef.current = null;
    }
    turnstileWidgetIdRef.current = turnstile.render(turnstileRef.current, {
      sitekey: TURNSTILE_SITE_KEY,
      size: "invisible",
      callback: (token: string) => setTurnstileToken(token),
      "expired-callback": () => setTurnstileToken(""),
      "error-callback": () => setTurnstileToken(""),
    });
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/reviews")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: ReviewsPayload | null) => {
        if (!cancelled && data) setPayload(data);
      })
      .catch(() => {
        if (!cancelled) {
          setPayload({
            reviews: [],
            stats: { count: 0, average: null },
            googleReviewsUrl: null,
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (TURNSTILE_SITE_KEY && getTurnstile()) renderTurnstile();
  }, [renderTurnstile]);

  const loaded = payload != null;
  const reviews = payload?.reviews ?? [];
  const count = payload?.stats.count ?? 0;
  const average = payload?.stats.average ?? null;
  const googleUrl = payload?.googleReviewsUrl ?? null;
  const hasRealReviews = count > 0 && average != null;

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setDone(false);
    setSubmitting(true);
    try {
      if (TURNSTILE_SITE_KEY && !turnstileToken) {
        throw new Error("Security check still loading — try again.");
      }
      const res = await fetch("/api/reviews/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          rating,
          body,
          company: "",
          _formStartedAt: formStartedAtRef.current,
          "cf-turnstile-response": turnstileToken,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Could not submit your review.");
      }
      setDone(true);
      setName("");
      setEmail("");
      setRating(0);
      setBody("");
      formStartedAtRef.current = Date.now() - 5000;
      setTurnstileToken("");
      const turnstile = getTurnstile();
      if (turnstileWidgetIdRef.current && turnstile) {
        try {
          turnstile.reset(turnstileWidgetIdRef.current);
        } catch {
          renderTurnstile();
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit your review.");
    } finally {
      setSubmitting(false);
    }
  }

  const headingClass = dark
    ? "text-2xl sm:text-[1.75rem] font-semibold tracking-tight text-white text-center"
    : "text-2xl sm:text-[1.75rem] font-semibold tracking-tight text-neutral-900 text-center";
  const mutedClass = dark ? "text-neutral-400" : "text-neutral-500";
  const cardClass = dark
    ? "rounded-[2px] border border-white/10 bg-white/5 p-5"
    : "rounded-[2px] border border-neutral-200 bg-white p-5";
  const inputClass = dark
    ? "w-full rounded-[2px] border border-white/15 bg-black/40 px-3 py-2.5 text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-white/30"
    : "w-full rounded-[2px] border border-neutral-200 bg-white px-3 py-2.5 text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-neutral-900/20";
  const labelClass = dark
    ? "mb-1.5 block text-xs font-medium tracking-wide text-neutral-300"
    : "mb-1.5 block text-xs font-medium tracking-wide text-neutral-600";

  return (
    <section
      id="customer-reviews"
      aria-labelledby="customer-reviews-heading"
      className={className}
    >
      {TURNSTILE_SITE_KEY ? (
        <>
          <Script
            src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
            strategy="afterInteractive"
            onLoad={renderTurnstile}
          />
          <div ref={turnstileRef} className="sr-only" aria-hidden />
        </>
      ) : null}

      <div className="mb-8 text-center">
        <h2 id="customer-reviews-heading" className={headingClass}>
          Customer reviews
        </h2>
        {hasRealReviews ? (
          <p className={`mt-3 text-sm ${mutedClass}`}>
            {average.toFixed(1)} average from {count} approved review
            {count === 1 ? "" : "s"}
          </p>
        ) : loaded ? (
          <p className={`mt-3 text-sm ${mutedClass}`}>
            Be the first to leave a review.
          </p>
        ) : null}
      </div>

      {loaded && googleUrl ? (
        <div className="mb-8 flex justify-center">
          <a
            href={googleUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={
              dark
                ? "inline-flex h-11 items-center justify-center rounded-[2px] bg-white px-6 text-sm font-medium text-neutral-900 transition-colors hover:bg-neutral-100"
                : "inline-flex h-11 items-center justify-center rounded-[2px] bg-neutral-900 px-6 text-sm font-medium text-white transition-colors hover:bg-black"
            }
          >
            Leave a Google Review
          </a>
        </div>
      ) : loaded ? (
        <p className={`mb-8 text-center text-sm ${mutedClass}`}>
          Google reviews will open soon.
        </p>
      ) : null}

      {hasRealReviews ? (
        <ul className="mb-10 grid gap-4 sm:grid-cols-2">
          {reviews.map((review) => (
            <li key={review.id} className={cardClass}>
              <div className="flex items-center justify-between gap-3">
                <p className={`text-sm font-semibold ${dark ? "text-white" : "text-neutral-900"}`}>
                  {review.name}
                </p>
                <StarRow rating={review.rating} tone={tone} />
              </div>
              <p className={`mt-3 text-sm leading-relaxed ${dark ? "text-neutral-300" : "text-neutral-600"}`}>
                {review.body}
              </p>
              <p className={`mt-3 text-xs ${mutedClass}`}>{formatReviewDate(review.createdAt)}</p>
            </li>
          ))}
        </ul>
      ) : null}

      <form onSubmit={onSubmit} className={`mx-auto max-w-xl ${cardClass}`}>
        <p className={`text-sm font-medium ${dark ? "text-white" : "text-neutral-900"}`}>
          Write a review
        </p>
        <p className={`mt-1 text-xs ${mutedClass}`}>
          Reviews are checked before they appear on the site.
        </p>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className={labelClass}>Name</span>
            <input
              className={inputClass}
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={80}
              required
              autoComplete="name"
            />
          </label>
          <label className="block">
            <span className={labelClass}>Email (optional)</span>
            <input
              className={inputClass}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              maxLength={160}
              autoComplete="email"
            />
          </label>
        </div>

        <fieldset className="mt-4">
          <legend className={labelClass}>Rating</legend>
          <div className="flex gap-1">
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setRating(value)}
                className="rounded-[2px] p-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400"
                aria-label={`${value} star${value === 1 ? "" : "s"}`}
                aria-pressed={rating === value}
              >
                <Star
                  className={`h-6 w-6 ${
                    value <= rating
                      ? dark
                        ? "fill-white text-white"
                        : "fill-neutral-900 text-neutral-900"
                      : dark
                        ? "text-neutral-600"
                        : "text-neutral-300"
                  }`}
                />
              </button>
            ))}
          </div>
        </fieldset>

        <label className="mt-4 block">
          <span className={labelClass}>Review</span>
          <textarea
            className={`${inputClass} min-h-[7rem] resize-y`}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            maxLength={2000}
            required
          />
        </label>

        <input
          type="text"
          name="company"
          tabIndex={-1}
          autoComplete="off"
          className="sr-only"
          aria-hidden
        />

        {error ? (
          <p className="mt-3 text-sm text-red-500">{error}</p>
        ) : null}
        {done ? (
          <p className={`mt-3 text-sm ${dark ? "text-emerald-300" : "text-emerald-700"}`}>
            Thanks — your review was submitted and will appear after approval.
          </p>
        ) : null}

        <button
          type="submit"
          disabled={submitting || rating < 1}
          className={
            dark
              ? "mt-5 inline-flex h-11 w-full items-center justify-center rounded-[2px] bg-white px-6 text-sm font-medium text-neutral-900 transition-colors hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-50"
              : "mt-5 inline-flex h-11 w-full items-center justify-center rounded-[2px] bg-neutral-900 px-6 text-sm font-medium text-white transition-colors hover:bg-black disabled:cursor-not-allowed disabled:opacity-50"
          }
        >
          {submitting ? "Submitting…" : "Submit review"}
        </button>
      </form>
    </section>
  );
}
