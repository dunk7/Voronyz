import type { Review } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { ensureReviewTable } from "@/lib/ensureReviewTable";
import { withTimeout } from "@/lib/ssrSafe";

export const REVIEW_STATUSES = ["pending", "approved", "rejected"] as const;
export type ReviewStatus = (typeof REVIEW_STATUSES)[number];

export const REVIEW_NAME_MAX = 80;
export const REVIEW_BODY_MIN = 8;
export const REVIEW_BODY_MAX = 2000;
export const REVIEW_EMAIL_MAX = 160;
export const REVIEW_MAX_PER_HOUR = 5;
export const REVIEW_MAX_PER_DAY = 12;

export type ReviewPublic = {
  id: string;
  name: string;
  rating: number;
  body: string;
  createdAt: string;
};

export type ReviewAdmin = {
  id: string;
  name: string;
  email: string | null;
  rating: number;
  body: string;
  status: ReviewStatus;
  createdAt: string;
  reviewedAt: string | null;
};

export type ReviewStats = {
  count: number;
  average: number;
};

export type ReviewSubmitInput = {
  name: string;
  email: string | null;
  rating: number;
  body: string;
};

export type ReviewFieldError = {
  error: string;
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isReviewStatus(value: string): value is ReviewStatus {
  return (REVIEW_STATUSES as readonly string[]).includes(value);
}

export function clampRating(value: unknown): number | null {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isInteger(n) || n < 1 || n > 5) return null;
  return n;
}

export function sanitizeReviewText(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim().slice(0, max);
}

export function parseReviewSubmitInput(raw: {
  name?: unknown;
  email?: unknown;
  rating?: unknown;
  body?: unknown;
}): ReviewSubmitInput | ReviewFieldError {
  const name = sanitizeReviewText(raw.name, REVIEW_NAME_MAX);
  if (name.length < 1) {
    return { error: "Please enter your name." };
  }

  const rating = clampRating(raw.rating);
  if (rating == null) {
    return { error: "Please choose a rating from 1 to 5." };
  }

  const body = sanitizeReviewText(raw.body, REVIEW_BODY_MAX);
  if (body.length < REVIEW_BODY_MIN) {
    return { error: "Please write a short review." };
  }

  const emailRaw =
    typeof raw.email === "string" ? raw.email.trim().slice(0, REVIEW_EMAIL_MAX) : "";
  if (emailRaw && !EMAIL_RE.test(emailRaw)) {
    return { error: "Please enter a valid email, or leave it blank." };
  }

  return {
    name,
    email: emailRaw || null,
    rating,
    body,
  };
}

/** Configured Google reviews URL only. Never invent a destination. */
export function googleReviewsUrl(): string | null {
  const explicit = (process.env.NEXT_PUBLIC_GOOGLE_REVIEWS_URL || "").trim();
  if (!explicit) return null;
  try {
    const parsed = new URL(explicit);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

export function googlePlaceId(): string | null {
  const placeId = (process.env.NEXT_PUBLIC_GOOGLE_PLACE_ID || "").trim();
  return placeId || null;
}

export function computeReviewStats(
  ratings: number[],
): ReviewStats | null {
  const valid = ratings.filter((n) => Number.isInteger(n) && n >= 1 && n <= 5);
  if (valid.length === 0) return null;
  const sum = valid.reduce((acc, n) => acc + n, 0);
  return {
    count: valid.length,
    average: Math.round((sum / valid.length) * 10) / 10,
  };
}

export function toPublicReview(row: Pick<Review, "id" | "name" | "rating" | "body" | "createdAt">): ReviewPublic {
  return {
    id: row.id,
    name: row.name,
    rating: row.rating,
    body: row.body,
    createdAt: row.createdAt.toISOString(),
  };
}

export function toAdminReview(row: Review): ReviewAdmin {
  const status = isReviewStatus(row.status) ? row.status : "pending";
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    rating: row.rating,
    body: row.body,
    status,
    createdAt: row.createdAt.toISOString(),
    reviewedAt: row.reviewedAt?.toISOString() ?? null,
  };
}

export async function listApprovedReviews(take = 50): Promise<ReviewPublic[]> {
  if (!process.env.DATABASE_URL?.trim()) return [];

  try {
    await ensureReviewTable();
    const rows = await prisma.review.findMany({
      where: { status: "approved" },
      orderBy: { reviewedAt: "desc" },
      take,
      select: {
        id: true,
        name: true,
        rating: true,
        body: true,
        createdAt: true,
      },
    });
    return rows.map(toPublicReview);
  } catch (err) {
    console.error("Failed to load approved reviews:", err);
    return [];
  }
}

export async function getApprovedReviewStats(): Promise<ReviewStats | null> {
  if (!process.env.DATABASE_URL?.trim()) return null;

  try {
    await ensureReviewTable();
    const rows = await prisma.review.findMany({
      where: { status: "approved" },
      select: { rating: true },
    });
    return computeReviewStats(rows.map((row) => row.rating));
  } catch (err) {
    console.error("Failed to load review stats:", err);
    return null;
  }
}

export async function getApprovedReviewStatsSafe(): Promise<ReviewStats | null> {
  // Hard-cap so layout SSR never waits on ensureReviewTable / Postgres cold start.
  return withTimeout(
    (async () => {
      try {
        return await getApprovedReviewStats();
      } catch (err) {
        console.error("Failed to load review stats safely:", err);
        return null;
      }
    })(),
    600,
    null,
    "getApprovedReviewStatsSafe"
  );
}

export async function persistPendingReview(
  input: ReviewSubmitInput & { ipHash: string },
): Promise<Review> {
  await ensureReviewTable();
  return prisma.review.create({
    data: {
      name: input.name,
      email: input.email,
      rating: input.rating,
      body: input.body,
      status: "pending",
      ipHash: input.ipHash,
    },
  });
}

export async function checkReviewSubmitRateLimit(
  ipHash: string,
): Promise<{ error: string; status: number } | null> {
  await ensureReviewTable();

  const now = Date.now();
  const hourAgo = new Date(now - 60 * 60 * 1000);
  const dayAgo = new Date(now - 24 * 60 * 60 * 1000);

  const [hourCount, dayCount] = await Promise.all([
    prisma.review.count({
      where: { ipHash, createdAt: { gte: hourAgo } },
    }),
    prisma.review.count({
      where: { ipHash, createdAt: { gte: dayAgo } },
    }),
  ]);

  if (hourCount >= REVIEW_MAX_PER_HOUR || dayCount >= REVIEW_MAX_PER_DAY) {
    return {
      error: "Too many reviews from this network. Please try again later.",
      status: 429,
    };
  }

  return null;
}

export async function listReviewsForAdmin(take = 200): Promise<ReviewAdmin[]> {
  await ensureReviewTable();
  const rows = await prisma.review.findMany({
    orderBy: { createdAt: "desc" },
    take,
  });
  const mapped = rows.map(toAdminReview);
  const rank = (status: ReviewStatus) =>
    status === "pending" ? 0 : status === "approved" ? 1 : 2;
  return mapped.sort((a, b) => {
    const byStatus = rank(a.status) - rank(b.status);
    if (byStatus !== 0) return byStatus;
    return b.createdAt.localeCompare(a.createdAt);
  });
}

export async function updateReviewStatus(
  id: string,
  status: ReviewStatus,
): Promise<ReviewAdmin | null> {
  if (!isReviewStatus(status)) return null;
  try {
    await ensureReviewTable();
    const row = await prisma.review.update({
      where: { id },
      data: {
        status,
        reviewedAt: new Date(),
      },
    });
    return toAdminReview(row);
  } catch {
    return null;
  }
}

export async function deleteReview(id: string): Promise<boolean> {
  try {
    await ensureReviewTable();
    await prisma.review.delete({ where: { id } });
    return true;
  } catch {
    return false;
  }
}
