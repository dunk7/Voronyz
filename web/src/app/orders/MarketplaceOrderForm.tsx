"use client";

import { useState } from "react";
import { Loader2, Plus } from "lucide-react";
import {
  MARKETPLACE_SOURCES,
  type MarketplaceManualFormInput,
} from "@/lib/marketplaceOrders";
import type { AdminOrder } from "@/lib/orderTypes";

const EMPTY_FORM: MarketplaceManualFormInput = {
  source: "etsy",
  externalOrderId: "",
  amountPaidCents: "",
  product: "",
  sizeLabel: "",
  color: "",
  buyerName: "",
  addressLine1: "",
  addressLine2: "",
  city: "",
  state: "",
  postalCode: "",
  country: "US",
  notes: "",
};

type Props = {
  onCreated: (order: AdminOrder) => void;
  onAuthLost: () => void;
};

export default function MarketplaceOrderForm({ onCreated, onAuthLost }: Props) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<MarketplaceManualFormInput>(EMPTY_FORM);
  const [amountDollars, setAmountDollars] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  function updateField<K extends keyof MarketplaceManualFormInput>(
    key: K,
    value: MarketplaceManualFormInput[K]
  ) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);

    const dollars = Number(amountDollars);
    const amountPaidCents = Number.isFinite(dollars)
      ? Math.round(dollars * 100)
      : -1;

    const payload: MarketplaceManualFormInput = {
      ...form,
      amountPaidCents,
    };

    try {
      const res = await fetch("/api/orders/admin/marketplace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.status === 401) {
        onAuthLost();
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const detail =
          Array.isArray(data.errors) && data.errors[0]?.message
            ? data.errors[0].message
            : data.error || "Failed to save marketplace order";
        throw new Error(detail);
      }
      if (data.order) {
        onCreated(data.order as AdminOrder);
      }
      setSuccess(
        data.created
          ? "Marketplace order added (paid)."
          : "Existing marketplace order updated."
      );
      setForm(EMPTY_FORM);
      setAmountDollars("");
      setOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-3 print:hidden">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => {
            setOpen((v) => !v);
            setError(null);
            setSuccess(null);
          }}
          className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[13px] font-medium text-neutral-700 ring-1 ring-black/10 hover:bg-white"
        >
          <Plus className="h-3.5 w-3.5" />
          Add marketplace order
        </button>
        {success ? (
          <p className="text-sm text-emerald-700">{success}</p>
        ) : null}
      </div>

      {open ? (
        <form
          onSubmit={submit}
          className="rounded-2xl bg-white p-4 sm:p-5 ring-1 ring-black/5 space-y-4"
        >
          <div>
            <h3 className="text-sm font-semibold text-neutral-900">
              Manual marketplace order
            </h3>
            <p className="mt-1 text-xs text-neutral-500">
              Marks the order Paid with the amount the buyer paid. Dedupes on
              source + external order id.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <label className="block text-xs font-medium text-neutral-600">
              Source
              <select
                required
                value={form.source}
                onChange={(e) => updateField("source", e.target.value)}
                className="mt-1 w-full rounded-xl border border-black/10 bg-white px-3 py-2.5 text-sm"
              >
                {MARKETPLACE_SOURCES.map((source) => (
                  <option key={source} value={source}>
                    {source}
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-xs font-medium text-neutral-600">
              External order id
              <input
                required
                value={form.externalOrderId}
                onChange={(e) => updateField("externalOrderId", e.target.value)}
                className="mt-1 w-full rounded-xl border border-black/10 px-3 py-2.5 text-sm"
                placeholder="e.g. 1234567890"
              />
            </label>

            <label className="block text-xs font-medium text-neutral-600">
              Amount paid ($)
              <input
                required
                inputMode="decimal"
                value={amountDollars}
                onChange={(e) => setAmountDollars(e.target.value)}
                className="mt-1 w-full rounded-xl border border-black/10 px-3 py-2.5 text-sm"
                placeholder="75.00"
              />
            </label>

            <label className="block text-xs font-medium text-neutral-600">
              Product
              <input
                required
                value={form.product}
                onChange={(e) => updateField("product", e.target.value)}
                className="mt-1 w-full rounded-xl border border-black/10 px-3 py-2.5 text-sm"
                placeholder="Recovery Air Slides"
              />
            </label>

            <label className="block text-xs font-medium text-neutral-600">
              Size label
              <input
                value={form.sizeLabel}
                onChange={(e) => updateField("sizeLabel", e.target.value)}
                className="mt-1 w-full rounded-xl border border-black/10 px-3 py-2.5 text-sm"
                placeholder="M11 or W9"
              />
            </label>

            <label className="block text-xs font-medium text-neutral-600">
              Color
              <input
                value={form.color}
                onChange={(e) => updateField("color", e.target.value)}
                className="mt-1 w-full rounded-xl border border-black/10 px-3 py-2.5 text-sm"
                placeholder="black"
              />
            </label>

            <label className="block text-xs font-medium text-neutral-600 sm:col-span-2 lg:col-span-3">
              Buyer name
              <input
                required
                value={form.buyerName}
                onChange={(e) => updateField("buyerName", e.target.value)}
                className="mt-1 w-full rounded-xl border border-black/10 px-3 py-2.5 text-sm"
              />
            </label>

            <label className="block text-xs font-medium text-neutral-600 sm:col-span-2">
              Address line 1
              <input
                required
                value={form.addressLine1}
                onChange={(e) => updateField("addressLine1", e.target.value)}
                className="mt-1 w-full rounded-xl border border-black/10 px-3 py-2.5 text-sm"
              />
            </label>

            <label className="block text-xs font-medium text-neutral-600">
              Address line 2
              <input
                value={form.addressLine2 ?? ""}
                onChange={(e) => updateField("addressLine2", e.target.value)}
                className="mt-1 w-full rounded-xl border border-black/10 px-3 py-2.5 text-sm"
              />
            </label>

            <label className="block text-xs font-medium text-neutral-600">
              City
              <input
                required
                value={form.city}
                onChange={(e) => updateField("city", e.target.value)}
                className="mt-1 w-full rounded-xl border border-black/10 px-3 py-2.5 text-sm"
              />
            </label>

            <label className="block text-xs font-medium text-neutral-600">
              State
              <input
                value={form.state}
                onChange={(e) => updateField("state", e.target.value)}
                className="mt-1 w-full rounded-xl border border-black/10 px-3 py-2.5 text-sm"
              />
            </label>

            <label className="block text-xs font-medium text-neutral-600">
              Postal code
              <input
                value={form.postalCode}
                onChange={(e) => updateField("postalCode", e.target.value)}
                className="mt-1 w-full rounded-xl border border-black/10 px-3 py-2.5 text-sm"
              />
            </label>

            <label className="block text-xs font-medium text-neutral-600">
              Country
              <input
                value={form.country}
                onChange={(e) => updateField("country", e.target.value)}
                className="mt-1 w-full rounded-xl border border-black/10 px-3 py-2.5 text-sm"
              />
            </label>

            <label className="block text-xs font-medium text-neutral-600 sm:col-span-2 lg:col-span-3">
              Notes (optional)
              <textarea
                value={form.notes ?? ""}
                onChange={(e) => updateField("notes", e.target.value)}
                rows={2}
                className="mt-1 w-full rounded-xl border border-black/10 px-3 py-2.5 text-sm"
              />
            </label>
          </div>

          {error ? (
            <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800">
              {error}
            </div>
          ) : null}

          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Save as paid
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-xl px-4 py-2.5 text-sm font-medium text-neutral-700 hover:bg-neutral-100"
            >
              Cancel
            </button>
          </div>
        </form>
      ) : null}
    </div>
  );
}
