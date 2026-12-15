"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import type { AnalyticsRange, AnalyticsSummary } from "@/lib/analyticsShared";

const RANGES: { id: AnalyticsRange; label: string }[] = [
  { id: "today", label: "Today" },
  { id: "7d", label: "7 days" },
  { id: "30d", label: "30 days" },
];

function formatSource(source: string) {
  if (!source) return "Direct";
  return source.charAt(0).toUpperCase() + source.slice(1);
}

function StatCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="rounded-2xl bg-white p-4 sm:p-5 ring-1 ring-black/5">
      <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
        {label}
      </p>
      <p className="mt-2 text-2xl font-semibold tracking-tight text-neutral-900 tabular-nums">
        {value}
      </p>
      {hint ? <p className="mt-1 text-xs text-neutral-500">{hint}</p> : null}
    </div>
  );
}

function FunnelBar({
  label,
  count,
  conversion,
  dropOff,
  max,
}: {
  label: string;
  count: number;
  conversion: number;
  dropOff: number;
  max: number;
}) {
  const width = max > 0 ? Math.max(4, Math.round((count / max) * 100)) : 0;
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="font-medium text-neutral-900">{label}</span>
        <span className="tabular-nums text-neutral-700">
          {count.toLocaleString()}
          <span className="ml-2 text-xs text-neutral-500">
            {conversion}% step · {dropOff}% drop
          </span>
        </span>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-neutral-100">
        <div
          className="h-full rounded-full bg-neutral-900 transition-[width] duration-300"
          style={{ width: `${width}%` }}
        />
      </div>
    </div>
  );
}

export default function AnalyticsPanel({
  refreshToken = 0,
  onAuthLost,
}: {
  refreshToken?: number;
  onAuthLost?: () => void;
}) {
  const [range, setRange] = useState<AnalyticsRange>("7d");
  const [data, setData] = useState<AnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/orders/admin/analytics?range=${encodeURIComponent(range)}`,
        { cache: "no-store" }
      );
      if (res.status === 401) {
        onAuthLost?.();
        return;
      }
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(
          typeof body.error === "string" ? body.error : "Failed to load"
        );
      }
      const json = (await res.json()) as AnalyticsSummary;
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load analytics");
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [range, onAuthLost]);

  useEffect(() => {
    void load();
  }, [load, refreshToken]);

  const funnelMax = data?.funnel[0]?.count || 1;
  const deviceTotal =
    (data?.devices.mobile || 0) +
    (data?.devices.desktop || 0) +
    (data?.devices.tablet || 0) +
    (data?.devices.unknown || 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-neutral-900">Analytics</h2>
          <p className="text-sm text-neutral-500">
            Anonymous visitor funnel — optimize for purchases.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {RANGES.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setRange(r.id)}
              className={`rounded-full px-3 py-1.5 text-sm font-medium transition ${
                range === r.id
                  ? "bg-neutral-900 text-white"
                  : "bg-white text-neutral-700 ring-1 ring-black/10 hover:bg-neutral-50"
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {error ? (
        <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      {loading && !data ? (
        <div className="flex items-center gap-2 text-sm text-neutral-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading analytics…
        </div>
      ) : null}

      {data ? (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard
              label="Visitors"
              value={data.visitors.toLocaleString()}
            />
            <StatCard
              label="Sessions"
              value={data.sessions.toLocaleString()}
            />
            <StatCard
              label="Page views"
              value={data.pageViews.toLocaleString()}
            />
            <StatCard
              label="Avg product time"
              value={
                data.avgProductTimeSeconds != null
                  ? `${data.avgProductTimeSeconds}s`
                  : "—"
              }
              hint="Time on product pages"
            />
          </div>

          <section className="rounded-2xl bg-white p-4 sm:p-5 ring-1 ring-black/5 space-y-4">
            <div>
              <h3 className="text-sm font-semibold uppercase tracking-wide text-neutral-500">
                Purchase funnel
              </h3>
              <p className="mt-1 text-sm text-neutral-500">
                Unique visitors at each step · conversion and drop-off vs previous
              </p>
            </div>
            <div className="space-y-4">
              {data.funnel.map((step) => (
                <FunnelBar
                  key={step.step}
                  label={step.label}
                  count={step.count}
                  conversion={step.conversionFromPrevious}
                  dropOff={step.dropOffFromPrevious}
                  max={funnelMax}
                />
              ))}
            </div>
          </section>

          <div className="grid gap-4 lg:grid-cols-2">
            <section className="rounded-2xl bg-white p-4 sm:p-5 ring-1 ring-black/5">
              <h3 className="text-sm font-semibold uppercase tracking-wide text-neutral-500">
                Top traffic sources
              </h3>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[280px] text-left text-sm">
                  <thead>
                    <tr className="text-xs uppercase tracking-wide text-neutral-500">
                      <th className="pb-2 font-semibold">Source</th>
                      <th className="pb-2 font-semibold text-right">Visitors</th>
                      <th className="pb-2 font-semibold text-right">Purchases</th>
                      <th className="pb-2 font-semibold text-right">Conv.</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.sources.length === 0 ? (
                      <tr>
                        <td
                          colSpan={4}
                          className="py-4 text-neutral-500"
                        >
                          No traffic yet in this range.
                        </td>
                      </tr>
                    ) : (
                      data.sources.map((row) => (
                        <tr
                          key={row.source}
                          className="border-t border-neutral-100"
                        >
                          <td className="py-2.5 font-medium text-neutral-900">
                            {formatSource(row.source)}
                          </td>
                          <td className="py-2.5 text-right tabular-nums text-neutral-700">
                            {row.visitors.toLocaleString()}
                          </td>
                          <td className="py-2.5 text-right tabular-nums text-neutral-700">
                            {row.purchases.toLocaleString()}
                          </td>
                          <td className="py-2.5 text-right tabular-nums text-neutral-700">
                            {row.conversion}%
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="rounded-2xl bg-white p-4 sm:p-5 ring-1 ring-black/5">
              <h3 className="text-sm font-semibold uppercase tracking-wide text-neutral-500">
                Top pages
              </h3>
              <ul className="mt-4 space-y-2">
                {data.topPages.length === 0 ? (
                  <li className="text-sm text-neutral-500">No page views yet.</li>
                ) : (
                  data.topPages.map((page) => (
                    <li
                      key={page.path}
                      className="flex items-center justify-between gap-3 text-sm"
                    >
                      <span className="truncate font-medium text-neutral-900">
                        {page.path}
                      </span>
                      <span className="shrink-0 tabular-nums text-neutral-600">
                        {page.views.toLocaleString()}
                      </span>
                    </li>
                  ))
                )}
              </ul>
            </section>
          </div>

          <section className="rounded-2xl bg-white p-4 sm:p-5 ring-1 ring-black/5">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-neutral-500">
              Devices
            </h3>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {(
                [
                  ["Mobile", data.devices.mobile],
                  ["Desktop", data.devices.desktop],
                  ["Tablet", data.devices.tablet],
                  ["Unknown", data.devices.unknown],
                ] as const
              ).map(([label, count]) => {
                const share =
                  deviceTotal > 0
                    ? Math.round((count / deviceTotal) * 1000) / 10
                    : 0;
                return (
                  <div key={label}>
                    <p className="text-xs text-neutral-500">{label}</p>
                    <p className="mt-1 text-lg font-semibold tabular-nums text-neutral-900">
                      {count.toLocaleString()}
                    </p>
                    <p className="text-xs text-neutral-500">{share}%</p>
                  </div>
                );
              })}
            </div>
          </section>

          {loading ? (
            <p className="flex items-center gap-2 text-xs text-neutral-400">
              <Loader2 className="h-3 w-3 animate-spin" />
              Refreshing…
            </p>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
