"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  BarChart3,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Loader2,
  LogOut,
  MessageSquare,
  Moon,
  ImageIcon,
  Package,
  Search,
  Sparkles,
  StickyNote,
  Tag,
  TrendingUp,
  Upload,
  Users,
} from "lucide-react";
import DiscountCodesAdminPanel from "./DiscountCodesAdminPanel";
import CreatorCodesAdminPanel from "./CreatorCodesAdminPanel";
import OrdersStatsPanel from "./OrdersStatsPanel";
import AnalyticsPanel from "./AnalyticsPanel";
import UploadsAdminPanel from "./UploadsAdminPanel";
import QuizResultsAdminPanel from "./QuizResultsAdminPanel";
import AffiliatesAdminPanel from "./AffiliatesAdminPanel";
import GalleryAdminPanel from "./GalleryAdminPanel";
import ReviewsAdminPanel from "@/components/reviews/ReviewsAdminPanel";
import MarketplaceOrderForm from "./MarketplaceOrderForm";
import { formatCentsAsCurrency } from "@/lib/money";
import {
  footwearSizeDisplayLabel,
  footwearSizeShortLabel,
} from "@/lib/footwearSizing";
import { SITE_ORDER_SOURCE } from "@/lib/marketplaceOrders";
import {
  formatShippingAddress,
  type AdminOrder,
  type OrderLineItem,
} from "@/lib/orderTypes";
import {
  canMarkOrderComplete,
  filterAndSortAdminOrders,
  isExpiredOrder,
  isUncompletedOrder,
  lineItemSummary,
  type OrdersSortDir,
  type OrdersSortKey,
  type OrdersView,
} from "@/lib/ordersAdminList";
import { dispatchSiteTheme } from "@/components/SiteTheme";

type SortKey = OrdersSortKey;
type SortDir = OrdersSortDir;
type AdminTab =
  | "orders"
  | "stats"
  | "analytics"
  | "discounts"
  | "creators"
  | "uploads"
  | "gallery"
  | "quiz"
  | "affiliates";

const ADMIN_SECTIONS = [
  { id: "orders" as const, label: "Orders", icon: Package },
  { id: "stats" as const, label: "Stats", icon: TrendingUp },
  { id: "analytics" as const, label: "Analytics", icon: BarChart3 },
  { id: "discounts" as const, label: "Discount codes", icon: Tag },
  { id: "creators" as const, label: "Creator codes", icon: Sparkles },
  { id: "uploads" as const, label: "Uploads", icon: Upload },
  { id: "gallery" as const, label: "Gallery", icon: ImageIcon },
  { id: "quiz" as const, label: "Quiz results", icon: MessageSquare },
  { id: "affiliates" as const, label: "Affiliates", icon: Users },
] satisfies {
  id: AdminTab;
  label: string;
  icon: typeof Package;
}[];

const MAX_ADMIN_NOTES_LENGTH = 4000;

const STATUS_STYLES: Record<string, string> = {
  paid: "bg-emerald-100 text-emerald-800",
  completed: "bg-blue-100 text-blue-800",
  preorder: "bg-violet-100 text-violet-900",
  pending: "bg-amber-100 text-amber-800",
  pending_nano: "bg-sky-100 text-sky-800",
  expired: "bg-neutral-200 text-neutral-700",
};

function statusClass(status: string) {
  return STATUS_STYLES[status] ?? "bg-neutral-100 text-neutral-700";
}

function formatDate(iso: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));
}

function itemDetails(item: OrderLineItem) {
  const parts: string[] = [];
  if (item.sizeLabel) {
    parts.push(item.sizeLabel);
  } else if (item.size) {
    if (item.size === "OWB" || item.size === "IWB") {
      parts.push(footwearSizeDisplayLabel(item.size, item.gender));
    } else {
      const display = footwearSizeDisplayLabel(item.size, item.gender);
      const short = footwearSizeShortLabel(item.size, item.gender);
      parts.push(
        short && item.gender ? `${display} (${short})` : display
      );
    }
  }
  if (item.baseColor) parts.push(item.baseColor);
  if (item.secondaryColor) parts.push(`+ ${item.secondaryColor}`);
  if (item.variantName && !item.baseColor) parts.push(item.variantName);
  if (item.studentName) parts.push(`Student: ${item.studentName}`);
  return parts.join(" · ");
}

function sourceBadgeClass(source: string) {
  if (source === SITE_ORDER_SOURCE) {
    return "bg-sky-50 text-sky-900 ring-1 ring-sky-200/80";
  }
  return "bg-orange-50 text-orange-900 ring-1 ring-orange-200/80";
}

function CopyButton({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    if (!text) return;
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
      disabled={!text}
      className="inline-flex items-center gap-1 rounded-md border border-black/10 px-2 py-1 text-xs text-neutral-700 hover:bg-neutral-50 disabled:opacity-40"
      title={`Copy ${label}`}
    >
      {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
      {copied ? "Copied" : label}
    </button>
  );
}

function SortButton({
  label,
  active,
  direction,
  onClick,
}: {
  label: string;
  active: boolean;
  direction: SortDir;
  onClick: () => void;
}) {
  const Icon = active ? (direction === "asc" ? ArrowUp : ArrowDown) : ArrowUpDown;
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
        active ? "bg-black text-white" : "bg-neutral-100 text-neutral-700 hover:bg-neutral-200"
      }`}
    >
      {label}
      <Icon className="h-3.5 w-3.5" />
    </button>
  );
}

function OrderNotesEditor({
  order,
  onSaved,
  onAuthLost,
}: {
  order: AdminOrder;
  onSaved: (order: AdminOrder) => void;
  onAuthLost: () => void;
}) {
  const [notes, setNotes] = useState(order.adminNotes ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedFlash, setSavedFlash] = useState(false);

  useEffect(() => {
    setNotes(order.adminNotes ?? "");
    setError(null);
    setSavedFlash(false);
  }, [order.id, order.adminNotes]);

  const dirty = notes !== (order.adminNotes ?? "");

  async function saveNotes() {
    if (saving) return;
    if (notes.length > MAX_ADMIN_NOTES_LENGTH) {
      setError(`Notes must be ${MAX_ADMIN_NOTES_LENGTH} characters or fewer`);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/orders/admin/${order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adminNotes: notes }),
      });
      if (res.status === 401) {
        onAuthLost();
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Failed to save notes");
      }
      if (data.order) {
        onSaved(data.order);
        setNotes(data.order.adminNotes ?? "");
      }
      setSavedFlash(true);
      window.setTimeout(() => setSavedFlash(false), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save notes");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-3 print:hidden">
      <div className="flex items-center justify-between gap-2">
        <h3 className="inline-flex items-center gap-1.5 text-sm font-semibold uppercase tracking-wide text-neutral-500">
          <StickyNote className="h-3.5 w-3.5" />
          Notes
        </h3>
        <span className="text-[11px] text-neutral-400">
          {notes.length}/{MAX_ADMIN_NOTES_LENGTH}
        </span>
      </div>
      <textarea
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        rows={4}
        placeholder="Internal notes for this order…"
        className="w-full resize-y rounded-xl border border-black/10 bg-neutral-50 px-3 py-2.5 text-sm leading-relaxed text-neutral-900 focus:outline-none focus:ring-2 focus:ring-black/10"
      />
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={saveNotes}
          disabled={saving || !dirty}
          className="inline-flex items-center gap-2 rounded-full bg-black px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-40"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {saving ? "Saving…" : savedFlash ? "Saved" : "Save notes"}
        </button>
        {dirty ? (
          <span className="text-xs text-amber-700">Unsaved changes</span>
        ) : null}
      </div>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
    </div>
  );
}

export default function OrdersAdminClient({
  initialTab = "orders",
}: {
  initialTab?: AdminTab;
} = {}) {
  const [authenticated, setAuthenticated] = useState<boolean | null>(null);
  const [configured, setConfigured] = useState(true);
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [ordersError, setOrdersError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [sortKey, setSortKey] = useState<SortKey>("date");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [ordersView, setOrdersView] = useState<OrdersView>("open");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [statusUpdatingId, setStatusUpdatingId] = useState<string | null>(null);
  const [statusUpdateError, setStatusUpdateError] = useState<string | null>(null);
  const [tab, setTab] = useState<AdminTab>(initialTab);
  const [ordersOpen, setOrdersOpen] = useState(initialTab === "orders");
  const [sectionsOpen, setSectionsOpen] = useState(false);
  const [uploadsRefresh, setUploadsRefresh] = useState(0);
  const [galleryRefresh, setGalleryRefresh] = useState(0);
  const [quizRefresh, setQuizRefresh] = useState(0);
  const [affiliatesRefresh, setAffiliatesRefresh] = useState(0);
  const [discountsRefresh, setDiscountsRefresh] = useState(0);
  const [creatorsRefresh, setCreatorsRefresh] = useState(0);
  const [analyticsRefresh, setAnalyticsRefresh] = useState(0);
  const [messageEnabled, setMessageEnabled] = useState<boolean | null>(null);
  const [messageToggleSaving, setMessageToggleSaving] = useState(false);
  const [messageToggleError, setMessageToggleError] = useState<string | null>(null);
  const [darkMode, setDarkMode] = useState<boolean | null>(null);
  const [darkModeSaving, setDarkModeSaving] = useState(false);
  const [darkModeError, setDarkModeError] = useState<string | null>(null);

  const checkAuth = useCallback(async () => {
    const res = await fetch("/api/orders/auth");
    const data = await res.json();
    setConfigured(data.configured !== false);
    setAuthenticated(Boolean(data.authenticated));
  }, []);

  const loadOrders = useCallback(async () => {
    setLoadingOrders(true);
    setOrdersError(null);
    try {
      const res = await fetch("/api/orders/admin");
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed to load orders");
      }
      const data = await res.json();
      setOrders(data.orders ?? []);
    } catch (err) {
      setOrdersError(err instanceof Error ? err.message : "Failed to load orders");
    } finally {
      setLoadingOrders(false);
    }
  }, []);

  const loadMessageSetting = useCallback(async () => {
    try {
      const res = await fetch("/api/orders/admin/message");
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed to load message app setting");
      }
      const data = await res.json();
      setMessageEnabled(Boolean(data.enabled));
      setMessageToggleError(null);
    } catch (err) {
      setMessageToggleError(
        err instanceof Error ? err.message : "Failed to load message app setting"
      );
    }
  }, []);

  const loadThemeSetting = useCallback(async () => {
    try {
      const res = await fetch("/api/orders/admin/theme");
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed to load dark mode setting");
      }
      const data = await res.json();
      setDarkMode(Boolean(data.dark));
      setDarkModeError(null);
    } catch (err) {
      setDarkModeError(
        err instanceof Error ? err.message : "Failed to load dark mode setting"
      );
    }
  }, []);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  useEffect(() => {
    if (authenticated) {
      loadOrders();
      loadMessageSetting();
      loadThemeSetting();
    }
  }, [authenticated, loadOrders, loadMessageSetting, loadThemeSetting]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoggingIn(true);
    setLoginError(null);
    try {
      const res = await fetch("/api/orders/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setLoginError(data.error || "Invalid password");
        return;
      }
      setPassword("");
      setAuthenticated(true);
    } catch {
      setLoginError("Could not sign in. Try again.");
    } finally {
      setLoggingIn(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/orders/auth", { method: "DELETE" });
    setAuthenticated(false);
    setOrders([]);
    setExpandedId(null);
    setTab("orders");
    setOrdersOpen(false);
    setSectionsOpen(false);
  }

  function selectTab(next: AdminTab) {
    setSectionsOpen(false);
    if (next === "orders") {
      setTab("orders");
      setOrdersOpen(true);
      return;
    }
    setTab(next);
    setOrdersOpen(false);
  }

  function handleRefresh() {
    if (tab === "orders" || tab === "stats") loadOrders();
    else if (tab === "analytics") setAnalyticsRefresh((n) => n + 1);
    else if (tab === "discounts") {
      loadOrders();
      setDiscountsRefresh((n) => n + 1);
    } else if (tab === "creators") {
      setCreatorsRefresh((n) => n + 1);
    } else if (tab === "gallery") setGalleryRefresh((n) => n + 1);
    else if (tab === "quiz") setQuizRefresh((n) => n + 1);
    else if (tab === "affiliates") setAffiliatesRefresh((n) => n + 1);
    else setUploadsRefresh((n) => n + 1);
    loadMessageSetting();
    loadThemeSetting();
  }

  useEffect(() => {
    function onOpenOrder(event: Event) {
      const detail = (event as CustomEvent<{ orderId?: string }>).detail;
      const orderId = detail?.orderId;
      if (!orderId) return;
      selectTab("orders");
      setExpandedId(orderId);
      setSearch(orderId);
    }
    window.addEventListener("orders-admin-open-order", onOpenOrder);
    return () =>
      window.removeEventListener("orders-admin-open-order", onOpenOrder);
  }, []);

  async function toggleMessageApp() {
    if (messageEnabled === null || messageToggleSaving) return;

    const nextEnabled = !messageEnabled;
    setMessageToggleSaving(true);
    setMessageToggleError(null);
    try {
      const res = await fetch("/api/orders/admin/message", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled: nextEnabled }),
      });
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Failed to update message app");
      }
      setMessageEnabled(Boolean(data.enabled));
    } catch (err) {
      setMessageToggleError(err instanceof Error ? err.message : "Failed to update message app");
    } finally {
      setMessageToggleSaving(false);
    }
  }

  async function toggleDarkMode() {
    if (darkMode === null || darkModeSaving) return;

    const previous = darkMode;
    const nextDark = !darkMode;
    setDarkMode(nextDark);
    dispatchSiteTheme(nextDark);
    setDarkModeSaving(true);
    setDarkModeError(null);
    try {
      const res = await fetch("/api/orders/admin/theme", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dark: nextDark }),
      });
      if (res.status === 401) {
        setAuthenticated(false);
        setDarkMode(previous);
        dispatchSiteTheme(previous);
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Failed to update dark mode");
      }
      const next = Boolean(data.dark);
      setDarkMode(next);
      dispatchSiteTheme(next);
    } catch (err) {
      setDarkMode(previous);
      dispatchSiteTheme(previous);
      setDarkModeError(err instanceof Error ? err.message : "Failed to update dark mode");
    } finally {
      setDarkModeSaving(false);
    }
  }

  async function updateOrderStatus(
    orderId: string,
    status: "completed" | "paid" | "preorder"
  ) {
    setStatusUpdatingId(orderId);
    setStatusUpdateError(null);
    try {
      const res = await fetch(`/api/orders/admin/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Failed to update order");
      }
      if (data.order) {
        setOrders((prev) => prev.map((o) => (o.id === orderId ? data.order : o)));
      }
    } catch (err) {
      setStatusUpdateError(err instanceof Error ? err.message : "Failed to update order");
    } finally {
      setStatusUpdatingId(null);
    }
  }

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir(key === "date" || key === "price" ? "desc" : "asc");
    }
  }

  const openOrdersCount = useMemo(
    () => orders.filter(isUncompletedOrder).length,
    [orders]
  );
  const completedOrdersCount = useMemo(
    () => orders.filter((o) => o.status === "completed").length,
    [orders]
  );
  const expiredOrdersCount = useMemo(
    () => orders.filter(isExpiredOrder).length,
    [orders]
  );
  const activeOrdersCount = useMemo(
    () => orders.filter((o) => !isExpiredOrder(o)).length,
    [orders]
  );
  const discountOrdersCount = useMemo(
    () => orders.filter((o) => Boolean(o.discountCode?.trim())).length,
    [orders]
  );
  const currentSection =
    ADMIN_SECTIONS.find((section) => section.id === tab) ?? ADMIN_SECTIONS[0];
  const CurrentSectionIcon = currentSection.icon;
  const currentSectionBadge =
    tab === "orders" && orders.length > 0
      ? openOrdersCount
      : tab === "discounts" && discountOrdersCount > 0
        ? discountOrdersCount
        : undefined;

  const filteredOrders = useMemo(
    () =>
      filterAndSortAdminOrders(orders, {
        ordersView,
        statusFilter,
        sourceFilter,
        search,
        sortKey,
        sortDir,
      }),
    [orders, ordersView, search, statusFilter, sourceFilter, sortKey, sortDir]
  );

  const sourceOptions = useMemo(() => {
    const set = new Set(
      orders.map((o) => (o.source || SITE_ORDER_SOURCE).toLowerCase())
    );
    return ["all", ...Array.from(set).sort((a, b) => a.localeCompare(b))];
  }, [orders]);

  const statusOptions = useMemo(() => {
    const scoped =
      ordersView === "open"
        ? orders.filter(isUncompletedOrder)
        : ordersView === "completed"
          ? orders.filter((o) => o.status === "completed")
          : ordersView === "expired"
            ? orders.filter(isExpiredOrder)
            : orders.filter((o) => !isExpiredOrder(o));
    const set = new Set(scoped.map((o) => o.status));
    return ["all", ...Array.from(set).sort()];
  }, [orders, ordersView]);

  if (authenticated === null) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-neutral-50">
        <Loader2 className="h-8 w-8 animate-spin text-neutral-400" />
      </div>
    );
  }

  if (!configured) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-neutral-50 p-6">
        <div className="max-w-md rounded-2xl bg-white p-8 shadow-sm ring-1 ring-black/10 text-center space-y-3">
          <Package className="h-10 w-10 mx-auto text-neutral-400" />
          <h1 className="text-xl font-semibold">Orders admin unavailable</h1>
          <p className="text-sm text-neutral-600">
            Set <code className="font-mono text-xs bg-neutral-100 px-1 py-0.5 rounded">ORDERS_ADMIN_PASSWORD</code> in
            your server environment (Netlify site settings) to enable this page.
          </p>
        </div>
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-neutral-50 p-6">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-sm ring-1 ring-black/10 space-y-5"
        >
          <div className="text-center space-y-1">
            <Package className="h-9 w-9 mx-auto text-neutral-800" />
            <h1 className="text-xl font-semibold">Voronyz Orders</h1>
            <p className="text-sm text-neutral-500">Enter your admin password</p>
          </div>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            autoComplete="current-password"
            className="w-full rounded-xl border border-black/10 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-black/20"
          />
          {loginError && <p className="text-sm text-red-600">{loginError}</p>}
          <button
            type="submit"
            disabled={loggingIn || !password}
            className="w-full rounded-full bg-black text-white py-3 text-sm font-medium hover:bg-neutral-800 disabled:opacity-50"
          >
            {loggingIn ? "Signing in…" : "View orders"}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-50 print:bg-white">
      <header className="sticky top-0 z-20 border-b border-black/5 bg-white print:hidden">
        <div className="container py-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold tracking-tight">Admin</h1>
            <p className="text-sm text-neutral-500">
              {tab === "orders"
                ? ordersOpen
                  ? `${filteredOrders.length} shown · ${openOrdersCount} uncompleted · ${completedOrdersCount} completed · ${expiredOrdersCount} expired`
                  : `${openOrdersCount} uncompleted · ${completedOrdersCount} completed · ${expiredOrdersCount} expired — click to expand`
                : tab === "stats"
                  ? "Revenue and order performance"
                  : tab === "discounts"
                  ? `${discountOrdersCount} used on orders`
                  : tab === "gallery"
                    ? "Approve customer review photos before they go live"
                    : tab === "quiz"
                      ? "Take the Quiz poll results"
                      : tab === "affiliates"
                        ? "Affiliate applications"
                        : "Customer file uploads"}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-3 rounded-full border border-black/10 bg-neutral-50 px-4 py-2">
              <Moon className="h-4 w-4 text-neutral-600" />
              <div className="text-left">
                <p className="text-xs font-medium text-neutral-800">Dark mode</p>
                <p className="text-[11px] text-neutral-500">
                  {darkMode === null
                    ? "Loading…"
                    : darkMode
                      ? "Site is dark"
                      : "Site is regular"}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={darkMode ?? false}
                aria-label="Choose dark or regular colors for the site"
                disabled={darkMode === null || darkModeSaving}
                onClick={toggleDarkMode}
                className={`relative h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-50 ${
                  darkMode ? "bg-emerald-500" : "bg-neutral-300"
                }`}
              >
                <span
                  className={`absolute top-0.5 left-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform ${
                    darkMode ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </div>
            <div className="flex items-center gap-3 rounded-full border border-black/10 bg-neutral-50 px-4 py-2">
              <MessageSquare className="h-4 w-4 text-neutral-600" />
              <div className="text-left">
                <p className="text-xs font-medium text-neutral-800">Message app</p>
                <p className="text-[11px] text-neutral-500">
                  {messageEnabled === null
                    ? "Loading…"
                    : messageEnabled
                      ? "Live at /message"
                      : "Offline"}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={messageEnabled ?? false}
                aria-label="Toggle message app"
                disabled={messageEnabled === null || messageToggleSaving}
                onClick={toggleMessageApp}
                className={`relative h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-50 ${
                  messageEnabled ? "bg-emerald-500" : "bg-neutral-300"
                }`}
              >
                <span
                  className={`absolute top-0.5 left-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform ${
                    messageEnabled ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </div>
            <button
              type="button"
              onClick={handleRefresh}
              disabled={
                (tab === "orders" || tab === "stats" || tab === "discounts") &&
                loadingOrders
              }
              className="rounded-full border border-black/10 px-4 py-2 text-sm hover:bg-neutral-50 disabled:opacity-50"
            >
              {(tab === "orders" || tab === "stats" || tab === "discounts") &&
              loadingOrders
                ? "Refreshing…"
                : "Refresh"}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1 rounded-full border border-black/10 px-4 py-2 text-sm hover:bg-neutral-50"
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </button>
          </div>
        </div>
        <nav
          className="min-w-0 border-t border-black/5 bg-neutral-50 print:hidden"
          aria-label="Admin sections"
        >
          <div className="container py-2 space-y-2">
            <button
              type="button"
              onClick={() => setSectionsOpen((open) => !open)}
              aria-expanded={sectionsOpen}
              className="inline-flex max-w-full items-center gap-2 rounded-xl bg-black px-3 py-2 text-sm font-semibold text-white"
            >
              <CurrentSectionIcon className="h-4 w-4 shrink-0" />
              <span className="truncate">{currentSection.label}</span>
              {currentSectionBadge != null ? (
                <span className="shrink-0 rounded-md bg-white/20 px-1.5 py-0.5 text-xs font-medium">
                  {currentSectionBadge}
                </span>
              ) : null}
              {sectionsOpen ? (
                <ChevronUp className="h-3.5 w-3.5 shrink-0 opacity-80" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-80" />
              )}
            </button>
            {sectionsOpen ? (
              <div className="grid min-w-0 grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-8">
                {ADMIN_SECTIONS.map(({ id, label, icon: Icon }) => {
                  const active = tab === id;
                  const badge =
                    id === "orders" && orders.length > 0
                      ? openOrdersCount
                      : id === "discounts" && discountOrdersCount > 0
                        ? discountOrdersCount
                        : undefined;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => selectTab(id)}
                      aria-pressed={active}
                      className={`inline-flex w-full min-w-0 items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${
                        active
                          ? "bg-black text-white"
                          : "bg-white text-neutral-700 ring-1 ring-black/10 hover:bg-neutral-100"
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{label}</span>
                      {badge != null ? (
                        <span
                          className={`shrink-0 rounded-md px-1.5 py-0.5 text-xs font-medium ${
                            active
                              ? "bg-white/20 text-white"
                              : "bg-neutral-100 text-neutral-600"
                          }`}
                        >
                          {badge}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>
        </nav>
      </header>

      <div className="container py-6 space-y-4 print:py-2">
        {messageToggleError ? (
          <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-200 print:hidden">
            {messageToggleError}
          </p>
        ) : null}
        {darkModeError ? (
          <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-200 print:hidden">
            {darkModeError}
          </p>
        ) : null}
        {tab === "uploads" ? (
          <div className="space-y-6">
            <UploadsAdminPanel
              refreshToken={uploadsRefresh}
              onAuthLost={() => setAuthenticated(false)}
            />
          </div>
        ) : null}

        {tab === "gallery" ? (
          <div className="space-y-8">
            <GalleryAdminPanel
              refreshToken={galleryRefresh}
              onAuthLost={() => setAuthenticated(false)}
            />
            <ReviewsAdminPanel />
          </div>
        ) : null}

        {tab === "quiz" ? (
          <QuizResultsAdminPanel
            refreshToken={quizRefresh}
            onAuthLost={() => setAuthenticated(false)}
          />
        ) : null}

        {tab === "affiliates" ? (
          <AffiliatesAdminPanel
            refreshToken={affiliatesRefresh}
            onAuthLost={() => setAuthenticated(false)}
            onCodesChanged={() => setDiscountsRefresh((n) => n + 1)}
          />
        ) : null}

        {tab === "stats" ? (
          <OrdersStatsPanel orders={orders} loading={loadingOrders} />
        ) : null}

        {tab === "analytics" ? (
          <AnalyticsPanel
            refreshToken={analyticsRefresh}
            onAuthLost={() => setAuthenticated(false)}
          />
        ) : null}

        {tab === "discounts" ? (
          <DiscountCodesAdminPanel
            orders={orders}
            loading={loadingOrders}
            refreshToken={discountsRefresh}
          />
        ) : null}

        {tab === "creators" ? (
          <CreatorCodesAdminPanel
            refreshToken={creatorsRefresh}
            onAuthLost={() => setAuthenticated(false)}
          />
        ) : null}

        {tab === "orders" ? (
        <div className="rounded-2xl bg-white ring-1 ring-black/5 overflow-hidden">
          <button
            type="button"
            onClick={() => setOrdersOpen((prev) => !prev)}
            aria-expanded={ordersOpen}
            className="w-full flex items-start justify-between gap-3 px-4 sm:px-5 py-4 text-left hover:bg-neutral-50 transition-colors print:hidden"
          >
            <div className="min-w-0">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-neutral-500">
                <Package className="h-3.5 w-3.5" />
                Orders
              </div>
              <h2 className="mt-1 text-base font-semibold text-neutral-900">
                Uncompleted, completed, and expired orders
              </h2>
              <p className="mt-1 text-sm text-neutral-500 max-w-2xl">
                {openOrdersCount} uncompleted · {completedOrdersCount} completed · {expiredOrdersCount} expired.{" "}
                {ordersOpen
                  ? "Rows stay collapsed so you can scan the full list; click one to expand details."
                  : "Click to open the compact order list."}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0 text-neutral-500 pt-1">
              <span className="rounded-md bg-neutral-100 px-2 py-0.5 text-xs font-medium text-neutral-600">
                {orders.length}
              </span>
              {ordersOpen ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </div>
          </button>

          {ordersOpen ? (
            <div className="border-t border-black/5 px-4 sm:px-5 pb-4 sm:pb-5 pt-4 space-y-4 print:border-0">
        <MarketplaceOrderForm
          onAuthLost={() => setAuthenticated(false)}
          onCreated={(order) => {
            setOrders((prev) => {
              const without = prev.filter((o) => o.id !== order.id);
              return [order, ...without];
            });
            setOrdersView("open");
            setSourceFilter(order.source || "all");
            setExpandedId(order.id);
          }}
        />

        <div className="space-y-2 print:hidden">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-500">
            Filter
          </p>
          <div
            className="flex flex-wrap gap-2"
            role="tablist"
            aria-label="Order filters"
          >
            {(
              [
                {
                  id: "open" as const,
                  label: "Uncompleted",
                  count: openOrdersCount,
                },
                {
                  id: "completed" as const,
                  label: "Completed",
                  count: completedOrdersCount,
                },
                {
                  id: "expired" as const,
                  label: "Expired",
                  count: expiredOrdersCount,
                },
                { id: "all" as const, label: "All", count: activeOrdersCount },
              ] as const
            ).map((view) => (
              <button
                key={view.id}
                type="button"
                role="tab"
                aria-selected={ordersView === view.id}
                onClick={() => {
                  setOrdersView(view.id);
                  setStatusFilter("all");
                  setExpandedId(null);
                }}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${
                  ordersView === view.id
                    ? "bg-black text-white"
                    : "bg-white text-neutral-700 ring-1 ring-black/10 hover:bg-neutral-100"
                }`}
              >
                {view.label}
                <span
                  className={`rounded-md px-1.5 py-0.5 text-xs font-medium ${
                    ordersView === view.id
                      ? "bg-white/20 text-white"
                      : "bg-neutral-100 text-neutral-600"
                  }`}
                >
                  {view.count}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 print:hidden">
          <div className="relative flex-1 min-w-[200px] max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, order #, address…"
              className="w-full rounded-xl border border-black/10 bg-white pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-black/10"
            />
          </div>
          {ordersView !== "completed" && ordersView !== "expired" ? (
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-black/10 bg-white px-3 py-2.5 text-sm"
            >
              {statusOptions.map((s) => (
                <option key={s} value={s}>
                  {s === "all" ? "All statuses" : s}
                </option>
              ))}
            </select>
          ) : null}
          <select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            className="rounded-xl border border-black/10 bg-white px-3 py-2.5 text-sm"
            aria-label="Filter by source"
          >
            {sourceOptions.map((s) => (
              <option key={s} value={s}>
                {s === "all" ? "All sources" : s}
              </option>
            ))}
          </select>
          {ordersView === "all" ? (
            <div className="flex flex-wrap items-center gap-2">
              <SortButton
                label="Date"
                active={sortKey === "date"}
                direction={sortDir}
                onClick={() => toggleSort("date")}
              />
              <SortButton
                label="Price"
                active={sortKey === "price"}
                direction={sortDir}
                onClick={() => toggleSort("price")}
              />
              <SortButton
                label="Name"
                active={sortKey === "name"}
                direction={sortDir}
                onClick={() => toggleSort("name")}
              />
              <SortButton
                label="Status"
                active={sortKey === "status"}
                direction={sortDir}
                onClick={() => toggleSort("status")}
              />
              <p className="text-xs text-neutral-500">Uncompleted first</p>
            </div>
          ) : (
            <p className="text-xs text-neutral-500">
              {ordersView === "open"
                ? "Uncompleted · oldest first"
                : ordersView === "expired"
                  ? "Expired unpaid · newest first"
                  : "Newest first"}
            </p>
          )}
        </div>

        {ordersError && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800">
            {ordersError}
          </div>
        )}

        {statusUpdateError && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800">
            {statusUpdateError}
          </div>
        )}

        {loadingOrders && orders.length === 0 ? (
          <div className="flex justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-neutral-400" />
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="rounded-2xl bg-white p-12 text-center text-neutral-500 ring-1 ring-black/5">
            {ordersView === "open"
              ? "No uncompleted orders."
              : ordersView === "completed"
                ? "No completed orders yet."
                : ordersView === "expired"
                  ? "No expired unpaid checkouts."
                  : "No orders match your filters."}
          </div>
        ) : (
          <div className="space-y-1.5">
            {filteredOrders.map((order, index) => {
              const expanded = expandedId === order.id;
              const shipName = order.shipping?.name || order.customer?.name || "—";
              const addressText = formatShippingAddress(order.shipping);
              const showUncompletedSection =
                ordersView === "all" &&
                index === 0 &&
                isUncompletedOrder(order);
              const showCompletedSection =
                ordersView === "all" &&
                order.status === "completed" &&
                (index === 0 || isUncompletedOrder(filteredOrders[index - 1]));

              return (
                <div key={order.id} className="space-y-1.5">
                  {showUncompletedSection ? (
                    <p className="pt-1 text-xs font-semibold uppercase tracking-[0.18em] text-neutral-500">
                      Uncompleted
                    </p>
                  ) : null}
                  {showCompletedSection ? (
                    <p className="pt-2 text-xs font-semibold uppercase tracking-[0.18em] text-neutral-500">
                      Completed
                    </p>
                  ) : null}
                <article
                  className="rounded-xl bg-white ring-1 ring-black/5 overflow-hidden print:break-inside-avoid print:ring-black/20"
                >
                  <button
                    type="button"
                    onClick={() => setExpandedId(expanded ? null : order.id)}
                    aria-expanded={expanded}
                    className="w-full text-left px-3 sm:px-4 py-2.5 flex items-center gap-3 hover:bg-neutral-50/80 print:hover:bg-transparent"
                  >
                    {expanded ? (
                      <ChevronUp className="h-4 w-4 shrink-0 text-neutral-400" />
                    ) : (
                      <ChevronDown className="h-4 w-4 shrink-0 text-neutral-400" />
                    )}
                    <div className="min-w-0 flex-1 grid gap-x-4 gap-y-0.5 sm:grid-cols-[minmax(0,1.1fr)_minmax(0,1.4fr)_auto] sm:items-center">
                      <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                        <span className="font-semibold text-sm truncate">
                          {order.orderNumber || order.id.slice(-8).toUpperCase()}
                        </span>
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium capitalize ${statusClass(order.status)}`}
                        >
                          {order.status.replace(/_/g, " ")}
                        </span>
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ${sourceBadgeClass(order.source || SITE_ORDER_SOURCE)}`}
                          title={
                            order.externalOrderId
                              ? `External id: ${order.externalOrderId}`
                              : undefined
                          }
                        >
                          {order.source || SITE_ORDER_SOURCE}
                        </span>
                        {order.adminNotes ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-1.5 py-0.5 text-[11px] font-medium text-amber-900">
                            <StickyNote className="h-3 w-3" />
                            Note
                          </span>
                        ) : null}
                        {order.creatorCode ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-fuchsia-50 px-1.5 py-0.5 text-[11px] font-medium text-fuchsia-900">
                            <Sparkles className="h-3 w-3" />
                            Creator
                          </span>
                        ) : null}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-neutral-800 truncate">{shipName}</p>
                        <p className="text-xs text-neutral-500 truncate">
                          {lineItemSummary(order.lineItems)}
                        </p>
                      </div>
                      <div className="flex items-baseline justify-between gap-4 sm:justify-end sm:text-right">
                        <p className="text-xs text-neutral-500 whitespace-nowrap">
                          {formatDate(order.createdAt)}
                        </p>
                        <p className="text-sm font-semibold tabular-nums">
                          {formatCentsAsCurrency(
                            order.amountPaidCents ?? order.totalCents,
                            order.currency
                          )}
                        </p>
                      </div>
                    </div>
                  </button>

                  {expanded && (
                    <div className="border-t border-black/5 px-5 py-5 space-y-5">
                      {(canMarkOrderComplete(order) ||
                        order.status === "completed") && (
                        <div className="flex flex-wrap items-center gap-2 print:hidden">
                          {canMarkOrderComplete(order) ? (
                            <button
                              type="button"
                              onClick={() => updateOrderStatus(order.id, "completed")}
                              disabled={statusUpdatingId === order.id}
                              className="inline-flex items-center gap-2 rounded-full bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                            >
                              {statusUpdatingId === order.id ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <Check className="h-4 w-4" />
                              )}
                              {order.status === "preorder"
                                ? "Mark shipped / complete"
                                : "Mark complete"}
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                updateOrderStatus(
                                  order.id,
                                  order.hasPreOrder ? "preorder" : "paid"
                                )
                              }
                              disabled={statusUpdatingId === order.id}
                              className="inline-flex items-center gap-2 rounded-full border border-black/10 px-4 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50 disabled:opacity-50"
                            >
                              {statusUpdatingId === order.id ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : null}
                              Mark incomplete
                            </button>
                          )}
                        </div>
                      )}
                      <div className="rounded-xl bg-neutral-50 px-4 py-3 text-sm text-neutral-800 ring-1 ring-black/5">
                        <p>
                          Source:{" "}
                          <span className="font-semibold">
                            {order.source || SITE_ORDER_SOURCE}
                          </span>
                          {order.externalOrderId ? (
                            <>
                              {" "}
                              · External id:{" "}
                              <span className="font-mono text-xs">
                                {order.externalOrderId}
                              </span>
                            </>
                          ) : null}
                        </p>
                      </div>

                      {order.creatorCode ? (
                        <div className="rounded-xl bg-fuchsia-50 px-4 py-3 text-sm text-fuchsia-950 ring-1 ring-fuchsia-200">
                          <p className="font-semibold">
                            Creator code {order.creatorCode}
                          </p>
                          {order.creatorName ? (
                            <p className="mt-0.5 text-fuchsia-900">
                              Creator: {order.creatorName}
                            </p>
                          ) : null}
                          <p className="mt-1 text-xs text-fuchsia-800">
                            $10 refundable deposit program — one pair of Recovery Air Slides.
                          </p>
                        </div>
                      ) : order.discountCode ? (
                        <div className="rounded-xl bg-neutral-50 px-4 py-3 text-sm text-neutral-800 ring-1 ring-black/5">
                          Discount code:{" "}
                          <span className="font-semibold">{order.discountCode}</span>
                        </div>
                      ) : null}

                      <div className="grid gap-6 lg:grid-cols-2 print:grid-cols-2">
                      <div className="space-y-3">
                        <h3 className="text-sm font-semibold uppercase tracking-wide text-neutral-500">
                          Ship to
                        </h3>
                        <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-neutral-900">
                          {addressText || "No shipping address on file"}
                        </pre>
                        <div className="flex flex-wrap gap-2 print:hidden">
                          <CopyButton text={addressText} label="Address" />
                          {order.customer?.email && (
                            <CopyButton text={order.customer.email} label="Email" />
                          )}
                          {order.customer?.phone && (
                            <CopyButton text={order.customer.phone} label="Phone" />
                          )}
                        </div>
                        {order.customer?.phone && (
                          <p className="text-sm text-neutral-600">Phone: {order.customer.phone}</p>
                        )}
                      </div>

                      <div className="space-y-3">
                        <h3 className="text-sm font-semibold uppercase tracking-wide text-neutral-500">
                          Items
                        </h3>
                        <ul className="space-y-4">
                          {order.lineItems.map((item, idx) => {
                            const details = itemDetails(item);
                            return (
                              <li key={idx} className="flex gap-3">
                                <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-neutral-100 ring-1 ring-black/5">
                                  {item.image ? (
                                    <Image
                                      src={item.image}
                                      alt={item.name}
                                      fill
                                      className="object-cover"
                                      sizes="64px"
                                    />
                                  ) : (
                                    <div className="flex h-full items-center justify-center text-neutral-400">
                                      <Package className="h-6 w-6" />
                                    </div>
                                  )}
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="font-medium text-sm">
                                    {item.isPreOrder && (
                                      <span className="mr-1.5 inline-flex rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-violet-900">
                                        Pre-order
                                      </span>
                                    )}
                                    {item.name}
                                  </p>
                                  {details && (
                                    <p className="text-xs text-neutral-600 mt-0.5">{details}</p>
                                  )}
                                  <p className="text-xs text-neutral-500 mt-1">
                                    Qty {item.quantity} ·{" "}
                                    {formatCentsAsCurrency(
                                      item.amount * item.quantity,
                                      order.currency
                                    )}
                                  </p>
                                </div>
                              </li>
                            );
                          })}
                        </ul>
                        <div className="pt-2 border-t border-black/5 text-sm space-y-1">
                          <div className="flex justify-between text-neutral-600">
                            <span>Subtotal</span>
                            <span>{formatCentsAsCurrency(order.subtotalCents, order.currency)}</span>
                          </div>
                          <div className="flex justify-between font-semibold">
                            <span>Amount paid</span>
                            <span>
                              {formatCentsAsCurrency(
                                order.amountPaidCents ?? order.totalCents,
                                order.currency
                              )}
                            </span>
                          </div>
                          {order.marketplaceFeeCents != null ? (
                            <div className="flex justify-between text-neutral-600">
                              <span>Marketplace fee</span>
                              <span>
                                {formatCentsAsCurrency(
                                  order.marketplaceFeeCents,
                                  order.currency
                                )}
                              </span>
                            </div>
                          ) : null}
                          {order.netCents != null ? (
                            <div className="flex justify-between text-neutral-600">
                              <span>Net</span>
                              <span>
                                {formatCentsAsCurrency(order.netCents, order.currency)}
                              </span>
                            </div>
                          ) : null}
                        </div>
                      </div>
                      </div>

                      <OrderNotesEditor
                        order={order}
                        onAuthLost={() => setAuthenticated(false)}
                        onSaved={(updated) =>
                          setOrders((prev) =>
                            prev.map((o) => (o.id === updated.id ? updated : o))
                          )
                        }
                      />
                    </div>
                  )}
                </article>
                </div>
              );
            })}
          </div>
        )}
          </div>
          ) : null}
        </div>
        ) : null}
      </div>
    </div>
  );
}
