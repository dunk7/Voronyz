"use client";

import { useCallback, useEffect, useState } from "react";
import type { ReviewAdmin } from "@/lib/reviews";

export default function ReviewsAdminPanel() {
  const [reviews, setReviews] = useState<ReviewAdmin[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/reviews/admin");
      if (res.status === 401 || res.status === 503) {
        setReviews(null);
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Could not load reviews.");
        return;
      }
      setReviews(Array.isArray(data.reviews) ? data.reviews : []);
    } catch {
      setReviews(null);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function setStatus(id: string, status: "approved" | "rejected") {
    setBusyId(id);
    setError(null);
    try {
      const res = await fetch(`/api/reviews/admin/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Update failed.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed.");
    } finally {
      setBusyId(null);
    }
  }

  if (!reviews) return null;

  const pending = reviews.filter((review) => review.status === "pending");

  return (
    <section className="mt-16 rounded-2xl border border-neutral-200 bg-white p-5">
      <h2 className="text-lg font-semibold text-neutral-900">Review moderation</h2>
      <p className="mt-1 text-sm text-neutral-500">
        {pending.length} pending review{pending.length === 1 ? "" : "s"}
      </p>
      {error ? <p className="mt-3 text-sm text-red-600">{error}</p> : null}
      {pending.length === 0 ? (
        <p className="mt-4 text-sm text-neutral-500">No pending reviews.</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {pending.map((review) => (
            <li
              key={review.id}
              className="rounded-xl border border-neutral-200 p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-neutral-900">
                    {review.name} · {review.rating}/5
                  </p>
                  {review.email ? (
                    <p className="text-xs text-neutral-500">{review.email}</p>
                  ) : null}
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={busyId === review.id}
                    onClick={() => void setStatus(review.id, "approved")}
                    className="rounded-md bg-neutral-900 px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50"
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    disabled={busyId === review.id}
                    onClick={() => void setStatus(review.id, "rejected")}
                    className="rounded-md border border-neutral-300 px-3 py-1.5 text-xs font-medium text-neutral-700 disabled:opacity-50"
                  >
                    Reject
                  </button>
                </div>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-neutral-600">{review.body}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
