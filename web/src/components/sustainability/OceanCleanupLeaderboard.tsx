"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import {
  OCEAN_CLEANUP_DONATE_URL,
  OCEAN_CLEANUP_ORG_NAME,
  type OceanCleanupEntry,
  totalPoundsFunded,
} from "@/lib/oceanCleanup";

type LeaderboardPayload = {
  entries: OceanCleanupEntry[];
  totalPounds: number;
};

function formatUsd(amount: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);
}

export default function OceanCleanupLeaderboard() {
  const [entries, setEntries] = useState<OceanCleanupEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/ocean-cleanup", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load leaderboard");
      const data = (await res.json()) as LeaderboardPayload;
      setEntries(Array.isArray(data.entries) ? data.entries : []);
    } catch {
      setEntries([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/ocean-cleanup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, amountUsd: amount }),
      });
      const data = (await res.json()) as {
        error?: string;
        entries?: OceanCleanupEntry[];
      };
      if (!res.ok) {
        setError(data.error || "Could not save your entry.");
        return;
      }
      if (Array.isArray(data.entries)) setEntries(data.entries);
      setName("");
      setAmount("");
      setSuccess(
        "Logged. Thank you — your donation still lives on The Ocean Cleanup’s site.",
      );
    } catch {
      setError("Could not save your entry right now. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const pounds = totalPoundsFunded(entries);

  return (
    <section
      className="rounded-[1.75rem] bg-white ring-1 ring-black/5 px-5 py-7 sm:px-8 sm:py-9"
      aria-labelledby="ocean-cleanup-leaderboard-heading"
    >
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
        <div className="max-w-xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-sky-700/80">
            Customer-funded cleanup
          </p>
          <h2
            id="ocean-cleanup-leaderboard-heading"
            className="mt-2 text-2xl font-semibold tracking-tight text-neutral-950 sm:text-3xl"
          >
            Voronyz Community Ocean Cleanup Leaderboard
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-neutral-600 sm:text-[15px]">
            Donate directly to {OCEAN_CLEANUP_ORG_NAME} (501(c)(3)), then
            optionally log your name and amount here. We show pounds of ocean
            plastic funded — inspired by TeamSeas-style leaderboards. Voronyz
            does not collect, hold, or process charitable funds.
          </p>
          <a
            href={OCEAN_CLEANUP_DONATE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 inline-flex items-center justify-center rounded-full bg-sky-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-800"
          >
            Donate to The Ocean Cleanup
          </a>
          <p className="mt-3 text-xs leading-relaxed text-neutral-500">
            Opens {OCEAN_CLEANUP_DONATE_URL} — American Friends of The Ocean
            Cleanup processes every gift. This is a community board, not an
            official corporate partnership claim.
          </p>
        </div>

        <div className="w-full max-w-sm rounded-2xl bg-sky-50/80 px-4 py-4 ring-1 ring-sky-100">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-sky-800/70">
            Community total
          </p>
          <p className="mt-1 text-3xl font-semibold tabular-nums text-sky-950">
            {loading ? "—" : pounds.toLocaleString()} lb
          </p>
          <p className="mt-1 text-xs text-sky-900/70">
            ocean plastic funded by logged gifts
          </p>
        </div>
      </div>

      <form
        onSubmit={onSubmit}
        className="mt-7 grid gap-3 rounded-2xl bg-neutral-50 p-4 ring-1 ring-black/5 sm:grid-cols-[1.2fr_0.8fr_auto] sm:items-end"
      >
        <label className="block text-sm">
          <span className="mb-1.5 block text-xs font-medium uppercase tracking-[0.14em] text-neutral-500">
            Name / handle
          </span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={40}
            required
            placeholder="e.g. Alex or @handle"
            className="w-full rounded-xl border border-black/10 bg-white px-3 py-2.5 text-sm text-neutral-900 outline-none focus:ring-2 focus:ring-sky-700/30"
          />
        </label>
        <label className="block text-sm">
          <span className="mb-1.5 block text-xs font-medium uppercase tracking-[0.14em] text-neutral-500">
            Gift amount (USD)
          </span>
          <input
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            inputMode="decimal"
            required
            placeholder="25"
            className="w-full rounded-xl border border-black/10 bg-white px-3 py-2.5 text-sm text-neutral-900 outline-none focus:ring-2 focus:ring-sky-700/30"
          />
        </label>
        <button
          type="submit"
          disabled={submitting}
          className="rounded-full bg-neutral-950 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-neutral-800 disabled:opacity-60"
        >
          {submitting ? "Logging…" : "Log my gift"}
        </button>
      </form>
      {error ? (
        <p className="mt-2 text-sm text-red-700" role="alert">
          {error}
        </p>
      ) : null}
      {success ? (
        <p className="mt-2 text-sm text-emerald-700" role="status">
          {success}
        </p>
      ) : null}

      <div className="mt-6 overflow-hidden rounded-2xl ring-1 ring-black/5">
        <table className="w-full text-left text-sm">
          <thead className="bg-neutral-950 text-white">
            <tr>
              <th className="px-4 py-3 font-medium">#</th>
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Gift</th>
              <th className="px-4 py-3 font-medium">Plastic funded</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-neutral-500">
                  Loading leaderboard…
                </td>
              </tr>
            ) : entries.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-neutral-500">
                  No logged gifts yet — be the first after you donate.
                </td>
              </tr>
            ) : (
              entries.map((entry, index) => (
                <tr
                  key={entry.id}
                  className={index % 2 === 0 ? "bg-white" : "bg-neutral-50"}
                >
                  <td className="px-4 py-3 tabular-nums text-neutral-500">
                    {index + 1}
                  </td>
                  <td className="px-4 py-3 font-medium text-neutral-900">
                    {entry.name}
                  </td>
                  <td className="px-4 py-3 tabular-nums text-neutral-700">
                    {formatUsd(entry.amountUsd)}
                  </td>
                  <td className="px-4 py-3 tabular-nums text-sky-800">
                    {entry.pounds.toLocaleString()} lb
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
