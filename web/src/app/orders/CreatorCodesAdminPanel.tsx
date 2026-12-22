"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Check, Copy, Loader2, Plus, Sparkles } from "lucide-react";
import {
  CREATOR_DEPOSIT_CENTS,
  type CreatorCodeRecord,
} from "@/lib/creatorCodes";
import { formatCentsAsCurrency } from "@/lib/money";

type CreatorCodesAdminPanelProps = {
  refreshToken?: number;
  onAuthLost?: () => void;
};

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore */
    }
  }
  return (
    <button
      type="button"
      onClick={copy}
      className="inline-flex items-center gap-1 rounded-md border border-black/10 px-2 py-1 text-xs text-neutral-700 hover:bg-neutral-50"
      title="Copy code"
    >
      {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

function statusLabel(row: CreatorCodeRecord): string {
  if (row.status === "deposit_refunded") return "Deposit refunded";
  if (row.status === "used") return "Used";
  return "Unused";
}

function statusClass(row: CreatorCodeRecord): string {
  if (row.status === "deposit_refunded") return "bg-sky-100 text-sky-900";
  if (row.status === "used") return "bg-amber-100 text-amber-900";
  return "bg-emerald-100 text-emerald-900";
}

export default function CreatorCodesAdminPanel({
  refreshToken = 0,
  onAuthLost,
}: CreatorCodesAdminPanelProps) {
  const [codes, setCodes] = useState<CreatorCodeRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [creatorName, setCreatorName] = useState("");
  const [note, setNote] = useState("");
  const [creating, setCreating] = useState(false);
  const [createMessage, setCreateMessage] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/creator-codes/admin");
      if (res.status === 401) {
        onAuthLost?.();
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to load creator codes");
      }
      setCodes(Array.isArray(data.codes) ? data.codes : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }, [onAuthLost]);

  useEffect(() => {
    void load();
  }, [load, refreshToken]);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (creating) return;
    setCreating(true);
    setCreateMessage(null);
    setError(null);
    try {
      const res = await fetch("/api/creator-codes/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          creatorName,
          note: note.trim() || null,
        }),
      });
      if (res.status === 401) {
        onAuthLost?.();
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Could not create code");
      }
      const created = data.code as CreatorCodeRecord;
      setCodes((prev) => [created, ...prev]);
      setCreatorName("");
      setNote("");
      setCreateMessage(`Created ${created.code} for ${created.creatorName}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create code");
    } finally {
      setCreating(false);
    }
  }

  async function toggleRefunded(row: CreatorCodeRecord) {
    if (togglingId) return;
    setTogglingId(row.id);
    setError(null);
    try {
      const res = await fetch("/api/creator-codes/admin", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: row.id,
          depositRefunded: !row.depositRefunded,
        }),
      });
      if (res.status === 401) {
        onAuthLost?.();
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Could not update");
      }
      const updated = data.code as CreatorCodeRecord;
      setCodes((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update");
    } finally {
      setTogglingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-white p-5 ring-1 ring-black/5 space-y-4">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-black p-2 text-white">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-base font-semibold">Creator codes</h2>
            <p className="mt-1 text-sm text-neutral-600">
              Generate a one-time code for a Trybe / UGC creator. The code makes{" "}
              <strong>exactly one pair of Recovery Air Slides</strong> cost{" "}
              {formatCentsAsCurrency(CREATOR_DEPOSIT_CENTS)} (refundable deposit).
              Other cart items stay full price. Cannot combine with FAMZERO, PINK2,
              or other discount codes. Domestic shipping stays free; international
              flat shipping is waived on creator-code orders.
            </p>
          </div>
        </div>

        <form onSubmit={handleCreate} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
          <label className="block text-sm">
            <span className="mb-1 block text-xs font-medium text-neutral-600">
              Creator name / handle
            </span>
            <input
              value={creatorName}
              onChange={(e) => setCreatorName(e.target.value)}
              required
              placeholder="@handle or name"
              className="w-full rounded-xl border border-black/10 px-3 py-2 text-sm outline-none focus:border-black/30"
            />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-xs font-medium text-neutral-600">
              Note (optional)
            </span>
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Campaign, ship-by date…"
              className="w-full rounded-xl border border-black/10 px-3 py-2 text-sm outline-none focus:border-black/30"
            />
          </label>
          <div className="flex items-end">
            <button
              type="submit"
              disabled={creating || !creatorName.trim()}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-black px-4 py-2.5 text-sm font-semibold text-white hover:bg-neutral-800 disabled:opacity-50 sm:w-auto"
            >
              {creating ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              Generate code
            </button>
          </div>
        </form>
        {createMessage ? (
          <p className="text-sm text-emerald-800">{createMessage}</p>
        ) : null}
        {error ? (
          <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-200">
            {error}
          </p>
        ) : null}
      </div>

      <div className="rounded-2xl bg-white ring-1 ring-black/5 overflow-hidden">
        <div className="border-b border-black/5 px-5 py-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold">All creator codes</h3>
          <button
            type="button"
            onClick={() => void load()}
            className="text-xs text-neutral-600 hover:text-black"
          >
            Refresh
          </button>
        </div>
        {loading && codes.length === 0 ? (
          <div className="flex justify-center py-16">
            <Loader2 className="h-6 w-6 animate-spin text-neutral-400" />
          </div>
        ) : codes.length === 0 ? (
          <p className="px-5 py-12 text-center text-sm text-neutral-500">
            No creator codes yet. Generate one above.
          </p>
        ) : (
          <ul className="divide-y divide-black/5">
            {codes.map((row) => (
              <li
                key={row.id}
                className="px-5 py-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <code className="text-sm font-semibold tracking-wide">
                      {row.code}
                    </code>
                    <CopyButton text={row.code} />
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ${statusClass(row)}`}
                    >
                      {statusLabel(row)}
                    </span>
                  </div>
                  <p className="text-sm text-neutral-800">
                    {row.creatorName}
                    {row.note ? (
                      <span className="text-neutral-500"> — {row.note}</span>
                    ) : null}
                  </p>
                  <p className="text-xs text-neutral-500">
                    Created {new Date(row.createdAt).toLocaleString()}
                    {row.usedAt
                      ? ` · Used ${new Date(row.usedAt).toLocaleString()}`
                      : ""}
                  </p>
                  {row.orderId ? (
                    <p className="text-xs">
                      Order:{" "}
                      <a
                        href={`#order-${row.orderId}`}
                        className="font-medium text-blue-700 underline-offset-2 hover:underline"
                        onClick={(e) => {
                          e.preventDefault();
                          // Switch to Orders tab via hash for the owner.
                          window.location.hash = `order-${row.orderId}`;
                          window.dispatchEvent(
                            new CustomEvent("orders-admin-open-order", {
                              detail: { orderId: row.orderId },
                            })
                          );
                        }}
                      >
                        {row.orderId}
                      </a>
                    </p>
                  ) : null}
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={row.depositRefunded}
                    disabled={togglingId === row.id}
                    onClick={() => void toggleRefunded(row)}
                    className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium disabled:opacity-50 ${
                      row.depositRefunded
                        ? "border-sky-300 bg-sky-50 text-sky-900"
                        : "border-black/10 bg-white text-neutral-700 hover:bg-neutral-50"
                    }`}
                  >
                    {togglingId === row.id ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : null}
                    {row.depositRefunded
                      ? "Deposit refunded ✓"
                      : "Mark deposit refunded"}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
