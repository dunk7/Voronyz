"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  BarChart3,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  ExternalLink,
  Loader2,
  LogOut,
  MessageSquare,
  Moon,
  MoreHorizontal,
  ImageIcon,
  Package,
  RefreshCw,
  Search,
  Sparkles,
  StickyNote,
  Sun,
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
import {
  formatOrderSourceLabel,
  SITE_ORDER_SOURCE,
} from "@/lib/marketplaceOrders";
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
  paid: "bg-emerald-50 text-emerald-700",
  completed: "bg-blue-50 text-blue-700",
  preorder: "bg-violet-50 text-violet-800",
  pending: "bg-amber-50 text-amber-800",
  pending_nano: "bg-sky-50 text-sky-800",
  expired: "bg-neutral-100 text-neutral-600",
};

function sourceBadgeClass(source: string) {
  const s = source.toLowerCase();
  if (s === "etsy") return "bg-orange-50 text-orange-800 ring-orange-200";
  if (s === "tiktok") return "bg-fuchsia-50 text-fuchsia-800 ring-fuchsia-200";
  if (s === "ebay") return "bg-blue-50 text-blue-800 ring-blue-200";
  if (s === "amazon") return "bg-amber-50 text-amber-900 ring-amber-200";
  if (s === SITE_ORDER_SOURCE || s === "voronyz.com") {
    return "bg-neutral-900 text-white ring-neutral-900";
  }
  return "bg-neutral-100 text-neutral-700 ring-neutral-200";
}

function formatShipByLabel(
  shipByDate: string | null | undefined
): { label: string; overdue: boolean } | null {
  if (!shipByDate) return null;
  const date = new Date(shipByDate);
  if (Number.isNaN(date.getTime())) {
    return { label: `Ship by ${shipByDate}`, overdue: false };
  }
  const day = date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const startOfShip = new Date(date);
  startOfShip.setHours(0, 0, 0, 0);
  const diffDays = Math.round(
    (startOfShip.getTime() - startOfToday.getTime()) / 86_400_000
  );
  if (diffDays < 0) return { label: `Ship by ${day} (overdue)`, overdue: true };
  if (diffDays === 0) return { label: `Ship by ${day} (today)`, overdue: false };
  return { label: `Ship by ${day}`, overdue: false };
}

function orderLabelHref(order: AdminOrder) {
  if (!order.labelUrl) return null;
  if (order.labelUrl.startsWith("http")) return order.labelUrl;
  if (order.labelUrl.startsWith("/")) return order.labelUrl;
  return `/api/orders/admin/${order.id}/label`;
}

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
      className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-600 hover:text-neutral-900 disabled:opacity-40"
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
      className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-colors ${
        active ? "bg-neutral-900 text-white" : "bg-white text-neutral-600 ring-1 ring-black/8 hover:bg-neutral-50"
      }`}
    >
      {label}
      <Icon className="h-3 w-3" />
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
    <div className="space-y-2 print:hidden">
      <div className="flex items-center justify-between gap-2">
        <h3 className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
          <StickyNote className="h-3 w-3" />
          Notes
        </h3>
        <span className="text-[11px] text-neutral-400">
          {notes.length}/{MAX_ADMIN_NOTES_LENGTH}
        </span>
      </div>
      <textarea
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        rows={3}
        placeholder="Internal notes…"
        className="w-full resize-y rounded-md border border-black/10 bg-white px-3 py-2 text-[13px] leading-relaxed text-neutral-900 focus:outline-none focus:ring-2 focus:ring-black/10"
      />
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={saveNotes}
          disabled={saving || !dirty}
          className="inline-flex items-center gap-1.5 rounded-md bg-neutral-900 px-3 py-1.5 text-[13px] font-medium text-white hover:bg-neutral-800 disabled:opacity-40"
        >
          {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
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
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const [uploadsRefresh, setUploadsRefresh] = useState(0);
  const [galleryRefresh, setGalleryRefresh] = useState(0);
  const [quizRefresh, setQuizRefresh] = useState(0);
  const [affiliatesRefresh, setAffiliatesRefresh] = useState(0);
  const [discountsRefresh, setDiscountsRefresh] = useState(0);
  const [creatorsRefresh, setCreatorsRefresh] = useState(0);
  const [analyticsRefresh, setAnalyticsRefresh] = useState(0);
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
      loadThemeSetting();
    }
  }, [authenticated, loadOrders, loadThemeSetting]);

  useEffect(() => {
    if (!menuOpen) return;
    function onPointerDown(event: MouseEvent) {
      if (!menuRef.current?.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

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
    setMenuOpen(false);
    await fetch("/api/orders/auth", { method: "DELETE" });
    setAuthenticated(false);
    setOrders([]);
    setExpandedId(null);
    setTab("orders");
  }

  function selectTab(next: AdminTab) {
    setTab(next);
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
  const refreshing =
    (tab === "orders" || tab === "stats" || tab === "discounts") && loadingOrders;

  const statusSummary =
    tab === "orders"
      ? `${openOrdersCount} open · ${completedOrdersCount} done`
      : tab === "stats"
        ? "Revenue"
        : tab === "analytics"
          ? "Traffic"
          : tab === "discounts"
            ? `${discountOrdersCount} used`
            : tab === "creators"
              ? "Creator codes"
              : tab === "gallery"
                ? "Photos & reviews"
                : tab === "quiz"
                  ? "Quiz"
                  : tab === "affiliates"
                    ? "Applications"
                    : "Uploads";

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
    <div className="min-h-screen bg-[#f7f7f8] print:bg-white">
      <header className="border-b border-black/[0.06] bg-white print:hidden">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-2.5 sm:px-6">
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-[15px] font-semibold tracking-tight text-neutral-900">
              {currentSection.label}
            </h1>
            <p className="truncate text-xs text-neutral-500">{statusSummary}</p>
          </div>
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            aria-label={refreshing ? "Refreshing" : "Refresh"}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
          </button>
          <div className="relative shrink-0" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              aria-label="Settings"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900"
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>
            {menuOpen ? (
              <div
                role="menu"
                className="absolute right-0 top-full z-30 mt-1.5 w-52 overflow-hidden rounded-lg border border-black/10 bg-white py-1 shadow-lg"
              >
                <button
                  type="button"
                  role="menuitem"
                  disabled={darkMode === null || darkModeSaving}
                  onClick={() => {
                    void toggleDarkMode();
                  }}
                  className="flex w-full items-center gap-2.5 px-3 py-2.5 text-left text-sm text-neutral-800 hover:bg-neutral-50 disabled:opacity-50"
                >
                  {darkMode ? (
                    <Sun className="h-4 w-4 text-neutral-500" />
                  ) : (
                    <Moon className="h-4 w-4 text-neutral-500" />
                  )}
                  <span className="flex-1">
                    {darkMode === null
                      ? "Theme…"
                      : darkMode
                        ? "Dark mode on"
                        : "Dark mode off"}
                  </span>
                  <span
                    aria-hidden
                    className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${
                      darkMode ? "bg-neutral-900" : "bg-neutral-300"
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${
                        darkMode ? "translate-x-4" : "translate-x-0"
                      }`}
                    />
                  </span>
                </button>
                <div className="my-1 border-t border-black/5" />
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    void handleLogout();
                  }}
                  className="flex w-full items-center gap-2.5 px-3 py-2.5 text-left text-sm text-neutral-800 hover:bg-neutral-50"
                >
                  <LogOut className="h-4 w-4 text-neutral-500" />
                  Sign out
                </button>
              </div>
            ) : null}
          </div>
        </div>
        <nav
          className="overflow-x-auto overscroll-x-contain border-t border-black/[0.04] [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          aria-label="Admin sections"
        >
          <div className="mx-auto flex max-w-5xl gap-0.5 px-3 sm:px-5">
            {ADMIN_SECTIONS.map(({ id, label }) => {
              const active = tab === id;
              const badge =
                id === "orders" && openOrdersCount > 0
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
                  className={`relative shrink-0 px-2.5 py-2 text-[13px] font-medium transition-colors ${
                    active
                      ? "text-neutral-900"
                      : "text-neutral-500 hover:text-neutral-800"
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5">
                    {label}
                    {badge != null ? (
                      <span
                        className={`rounded px-1 py-px text-[10px] font-semibold tabular-nums ${
                          active
                            ? "bg-neutral-900 text-white"
                            : "bg-neutral-200 text-neutral-600"
                        }`}
                      >
                        {badge}
                      </span>
                    ) : null}
                  </span>
                  {active ? (
                    <span className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-neutral-900" />
                  ) : null}
                </button>
              );
            })}
          </div>
        </nav>
      </header>

      <div className="mx-auto max-w-5xl space-y-4 px-4 py-4 sm:px-6 sm:py-5 print:py-2">
        {darkModeError ? (
          <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700 print:hidden">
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
        <div className="space-y-3">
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

        <div
          className="flex gap-1 overflow-x-auto overscroll-x-contain pb-0.5 print:hidden [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          role="tablist"
          aria-label="Order filters"
        >
          {(
            [
              {
                id: "open" as const,
                label: "Open",
                count: openOrdersCount,
              },
              {
                id: "completed" as const,
                label: "Done",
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
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[13px] font-medium transition-colors ${
                ordersView === view.id
                  ? "bg-neutral-900 text-white"
                  : "bg-white text-neutral-600 ring-1 ring-black/8 hover:bg-neutral-50"
              }`}
            >
              {view.label}
              <span
                className={`tabular-nums text-[11px] ${
                  ordersView === view.id ? "text-white/70" : "text-neutral-400"
                }`}
              >
                {view.count}
              </span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <div className="relative min-w-[180px] flex-1">
            <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search orders…"
              className="w-full rounded-md border border-black/10 bg-white py-2 pl-8 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-black/10"
            />
          </div>
          {ordersView !== "completed" && ordersView !== "expired" ? (
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-md border border-black/10 bg-white px-2.5 py-2 text-sm"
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
            className="rounded-md border border-black/10 bg-white px-2.5 py-2 text-sm"
            aria-label="Filter by source"
          >
            {sourceOptions.map((s) => (
              <option key={s} value={s}>
                {s === "all" ? "All sources" : formatOrderSourceLabel(s)}
              </option>
            ))}
          </select>
          {ordersView === "all" ? (
            <div className="flex flex-wrap items-center gap-1.5">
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
            </div>
          ) : null}
        </div>

        {ordersError && (
          <div className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">
            {ordersError}
          </div>
        )}

        {statusUpdateError && (
          <div className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">
            {statusUpdateError}
          </div>
        )}

        {loadingOrders && orders.length === 0 ? (
          <div className="flex justify-center py-16">
            <Loader2 className="h-6 w-6 animate-spin text-neutral-400" />
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="rounded-lg bg-white px-4 py-10 text-center text-sm text-neutral-500 ring-1 ring-black/5">
            {ordersView === "open"
              ? "No open orders."
              : ordersView === "completed"
                ? "No completed orders yet."
                : ordersView === "expired"
                  ? "No expired unpaid checkouts."
                  : "No orders match your filters."}
          </div>
        ) : (
          <div className="divide-y divide-black/[0.06] overflow-hidden rounded-lg bg-white ring-1 ring-black/5">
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
              const source = order.source || SITE_ORDER_SOURCE;
              const sourceLabel = formatOrderSourceLabel(source);
              const shipBy = formatShipByLabel(order.shipByDate);
              const labelHref = orderLabelHref(order);
              const metaBits = [
                order.discountCode ? `Code ${order.discountCode}` : null,
                order.creatorCode ? `Creator ${order.creatorCode}` : null,
              ].filter(Boolean) as string[];

              return (
                <div key={order.id}>
                  {showUncompletedSection ? (
                    <p className="bg-neutral-50 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                      Open
                    </p>
                  ) : null}
                  {showCompletedSection ? (
                    <p className="bg-neutral-50 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                      Completed
                    </p>
                  ) : null}
                <article className="print:break-inside-avoid">
                  <button
                    type="button"
                    onClick={() => setExpandedId(expanded ? null : order.id)}
                    aria-expanded={expanded}
                    className="flex w-full items-start gap-2.5 px-3.5 py-3 text-left hover:bg-neutral-50/80 print:hover:bg-transparent"
                  >
                    {expanded ? (
                      <ChevronUp className="mt-0.5 h-4 w-4 shrink-0 text-neutral-400" />
                    ) : (
                      <ChevronDown className="mt-0.5 h-4 w-4 shrink-0 text-neutral-400" />
                    )}
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="truncate text-[15px] font-semibold text-neutral-900">
                              {shipName}
                            </p>
                            <span
                              className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-wide ring-1 ${sourceBadgeClass(source)}`}
                            >
                              {sourceLabel}
                            </span>
                          </div>
                          <p className="truncate text-[13px] text-neutral-600">
                            {lineItemSummary(order.lineItems)}
                          </p>
                        </div>
                        <p className="shrink-0 text-[15px] font-semibold tabular-nums text-neutral-900">
                          {formatCentsAsCurrency(
                            order.amountPaidCents ?? order.totalCents,
                            order.currency
                          )}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-neutral-500">
                        <span className="tabular-nums">
                          {order.orderNumber || order.id.slice(-8).toUpperCase()}
                        </span>
                        <span aria-hidden>·</span>
                        <span
                          className={`inline-flex rounded px-1.5 py-px text-[11px] font-medium capitalize ${statusClass(order.status)}`}
                        >
                          {order.status.replace(/_/g, " ")}
                        </span>
                        <span aria-hidden>·</span>
                        <span className="whitespace-nowrap">
                          {formatDate(order.createdAt)}
                        </span>
                        {shipBy ? (
                          <>
                            <span aria-hidden>·</span>
                            <span
                              className={
                                shipBy.overdue
                                  ? "font-medium text-red-700"
                                  : "text-neutral-600"
                              }
                            >
                              {shipBy.label}
                            </span>
                          </>
                        ) : null}
                        {order.adminNotes ? (
                          <>
                            <span aria-hidden>·</span>
                            <span className="inline-flex items-center gap-0.5 text-amber-700">
                              <StickyNote className="h-3 w-3" />
                              Note
                            </span>
                          </>
                        ) : null}
                      </div>
                    </div>
                  </button>

                  {expanded && (
                    <div className="space-y-4 border-t border-black/[0.05] px-3.5 pb-4 pt-3 sm:px-4">
                      {(canMarkOrderComplete(order) ||
                        order.status === "completed") && (
                        <div className="flex flex-wrap items-center gap-2 print:hidden">
                          {canMarkOrderComplete(order) ? (
                            <button
                              type="button"
                              onClick={() => updateOrderStatus(order.id, "completed")}
                              disabled={statusUpdatingId === order.id}
                              className="inline-flex items-center gap-1.5 rounded-md bg-neutral-900 px-3 py-1.5 text-[13px] font-medium text-white hover:bg-neutral-800 disabled:opacity-50"
                            >
                              {statusUpdatingId === order.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Check className="h-3.5 w-3.5" />
                              )}
                              {order.status === "preorder"
                                ? "Mark shipped"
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
                              className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[13px] font-medium text-neutral-700 ring-1 ring-black/10 hover:bg-neutral-50 disabled:opacity-50"
                            >
                              {statusUpdatingId === order.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : null}
                              Mark incomplete
                            </button>
                          )}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-2 print:hidden">
                        {order.externalOrderUrl ? (
                          <a
                            href={order.externalOrderUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[12px] font-medium text-neutral-800 ring-1 ring-black/10 hover:bg-neutral-50"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            Open on {sourceLabel}
                          </a>
                        ) : null}
                        {labelHref ? (
                          <a
                            href={labelHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-md bg-neutral-900 px-2.5 py-1.5 text-[12px] font-medium text-white hover:bg-neutral-800"
                          >
                            <Download className="h-3.5 w-3.5" />
                            Shipping label
                          </a>
                        ) : null}
                        {order.trackingNumber ? (
                          <span className="inline-flex items-center rounded-md bg-neutral-100 px-2.5 py-1.5 font-mono text-[11px] text-neutral-700">
                            Tracking {order.trackingNumber}
                          </span>
                        ) : null}
                      </div>

                      {metaBits.length > 0 ||
                      order.externalOrderId ||
                      order.creatorName ? (
                        <p className="flex flex-wrap gap-x-3 gap-y-1 text-[12px] text-neutral-500">
                          <span className="font-medium text-neutral-700">
                            {sourceLabel}
                          </span>
                          {metaBits.map((bit) => (
                            <span key={bit}>{bit}</span>
                          ))}
                          {order.externalOrderId ? (
                            <span className="font-mono text-[11px]">
                              {order.externalOrderId}
                            </span>
                          ) : null}
                          {order.creatorName ? (
                            <span>{order.creatorName}</span>
                          ) : null}
                        </p>
                      ) : null}

                      <div className="grid gap-5 sm:grid-cols-2">
                      <div className="space-y-2">
                        <h3 className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                          Ship to
                        </h3>
                        <pre className="whitespace-pre-wrap font-sans text-[13px] leading-relaxed text-neutral-900">
                          {addressText || "No shipping address on file"}
                        </pre>
                        {order.customer?.phone ? (
                          <p className="text-[13px] text-neutral-600">
                            {order.customer.phone}
                          </p>
                        ) : null}
                        <div className="flex flex-wrap gap-3 print:hidden">
                          <CopyButton text={addressText} label="Address" />
                          {order.customer?.email && (
                            <CopyButton text={order.customer.email} label="Email" />
                          )}
                          {order.customer?.phone && (
                            <CopyButton text={order.customer.phone} label="Phone" />
                          )}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <h3 className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                          Items
                        </h3>
                        <ul className="space-y-3">
                          {order.lineItems.map((item, idx) => {
                            const details = itemDetails(item);
                            return (
                              <li key={idx} className="flex gap-2.5">
                                <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded bg-neutral-100">
                                  {item.image ? (
                                    <Image
                                      src={item.image}
                                      alt={item.name}
                                      fill
                                      className="object-cover"
                                      sizes="48px"
                                    />
                                  ) : (
                                    <div className="flex h-full items-center justify-center text-neutral-400">
                                      <Package className="h-4 w-4" />
                                    </div>
                                  )}
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="text-[13px] font-medium text-neutral-900">
                                    {item.isPreOrder ? (
                                      <span className="mr-1.5 text-[11px] font-semibold text-violet-700">
                                        Pre-order
                                      </span>
                                    ) : null}
                                    {item.name}
                                  </p>
                                  {details ? (
                                    <p className="mt-0.5 text-[12px] text-neutral-500">
                                      {details}
                                    </p>
                                  ) : null}
                                  <p className="mt-0.5 text-[12px] text-neutral-500">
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
                        <div className="space-y-1 border-t border-black/[0.06] pt-2 text-[13px]">
                          <div className="flex justify-between text-neutral-500">
                            <span>Subtotal</span>
                            <span className="tabular-nums">
                              {formatCentsAsCurrency(order.subtotalCents, order.currency)}
                            </span>
                          </div>
                          <div className="flex justify-between font-semibold text-neutral-900">
                            <span>Paid</span>
                            <span className="tabular-nums">
                              {formatCentsAsCurrency(
                                order.amountPaidCents ?? order.totalCents,
                                order.currency
                              )}
                            </span>
                          </div>
                          {order.marketplaceFeeCents != null ? (
                            <div className="flex justify-between text-neutral-500">
                              <span>Marketplace fee</span>
                              <span className="tabular-nums">
                                {formatCentsAsCurrency(
                                  order.marketplaceFeeCents,
                                  order.currency
                                )}
                              </span>
                            </div>
                          ) : null}
                          {order.netCents != null ? (
                            <div className="flex justify-between text-neutral-500">
                              <span>Net</span>
                              <span className="tabular-nums">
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
    </div>
  );
}
