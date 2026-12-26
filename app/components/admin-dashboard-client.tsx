"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import { formatPriceGhs } from "@/lib/format-price";

export type RecentOrderItem = {
  product_name: string;
  quantity: number;
  size?: string | null;
  image_url?: string | null;
};

export type RecentOrder = {
  id: string;
  customer_name: string | null;
  customer_email?: string | null;
  total_amount?: number | string | null;
  created_at?: string | null;
  status: string;
  payment_status?: "pending" | "paid" | "failed" | null;
  payment_reference?: string | null;
  order_items: RecentOrderItem[];
};

type ThemeMode = "light" | "dark";

const THEME_STORAGE_KEY = "admin_dashboard_theme";

const SIZE_OPTIONS = ["S", "M", "L", "XL", "2XL"] as const;

const STATUS_OPTIONS = [
  "pending",
  "processing",
  "ready",
  "shipped",
  "delivered",
  "cancelled",
] as const;

const PIPELINE_STEPS = [
  "pending",
  "processing",
  "ready",
  "shipped",
  "delivered",
] as const;

const FULFILLMENT_STATUSES = new Set([
  "processing",
  "ready",
  "shipped",
  "delivered",
]);

const STATUS_META: Record<
  string,
  {
    lightPill: string;
    darkPill: string;
    dot: string;
    border: string;
    label: string;
  }
> = {
  pending: {
    lightPill: "bg-amber-500/12 text-amber-900 border-amber-500/30",
    darkPill: "bg-amber-500/15 text-amber-200 border-amber-400/30",
    dot: "bg-amber-500",
    border: "border-l-amber-500",
    label: "Pending",
  },
  processing: {
    lightPill: "bg-sky-500/12 text-sky-900 border-sky-500/30",
    darkPill: "bg-sky-500/15 text-sky-200 border-sky-400/30",
    dot: "bg-sky-500",
    border: "border-l-sky-500",
    label: "Processing",
  },
  ready: {
    lightPill: "bg-indigo-500/12 text-indigo-900 border-indigo-500/30",
    darkPill: "bg-indigo-500/15 text-indigo-200 border-indigo-400/30",
    dot: "bg-indigo-500",
    border: "border-l-indigo-500",
    label: "Ready",
  },
  shipped: {
    lightPill: "bg-violet-500/12 text-violet-900 border-violet-500/30",
    darkPill: "bg-violet-500/15 text-violet-200 border-violet-400/30",
    dot: "bg-violet-500",
    border: "border-l-violet-500",
    label: "Shipped",
  },
  delivered: {
    lightPill: "bg-emerald-500/12 text-emerald-900 border-emerald-500/30",
    darkPill: "bg-emerald-500/15 text-emerald-200 border-emerald-400/30",
    dot: "bg-emerald-500",
    border: "border-l-emerald-500",
    label: "Delivered",
  },
  cancelled: {
    lightPill: "bg-rose-500/12 text-rose-900 border-rose-500/30",
    darkPill: "bg-rose-500/15 text-rose-200 border-rose-400/30",
    dot: "bg-rose-500",
    border: "border-l-rose-500",
    label: "Cancelled",
  },
};

function canSelectStatus(order: RecentOrder, nextStatus: string) {
  if (nextStatus === order.status) return true;

  const paymentStatus = order.payment_status ?? "paid";
  const hasActivePayment =
    paymentStatus === "pending" && Boolean(order.payment_reference);

  if (nextStatus === "cancelled" && hasActivePayment) return false;
  if (paymentStatus !== "paid" && FULFILLMENT_STATUSES.has(nextStatus)) {
    return false;
  }

  return true;
}

function formatMoney(value: number | string | null | undefined) {
  if (value === null || value === undefined || value === "") return "—";
  const num = Number(value);
  return Number.isFinite(num) ? formatPriceGhs(num) : String(value);
}

export function AdminDashboardClient({
  initialOrders,
}: {
  initialOrders: RecentOrder[];
}) {
  const [theme, setTheme] = useState<ThemeMode>("light");
  const [orders, setOrders] = useState<RecentOrder[]>(initialOrders);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [sizeFilter, setSizeFilter] = useState<string>("all");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [activeOrderId, setActiveOrderId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [bulkUpdating, setBulkUpdating] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const isDark = theme === "dark";

  useEffect(() => {
    let frame = 0;
    try {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === "dark" || saved === "light") {
        frame = window.requestAnimationFrame(() => setTheme(saved));
      }
    } catch {
      // Ignore storage access errors
    }
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  function updateTheme(next: ThemeMode) {
    setTheme(next);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Ignore storage access errors
    }
  }

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.tagName === "SELECT";

      if (e.key === "/" && !isTyping) {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === "Escape") {
        setActiveOrderId(null);
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const summary = useMemo(() => {
    const counts: Record<string, number> = { all: orders.length };
    for (const status of STATUS_OPTIONS) counts[status] = 0;

    let paidCount = 0;
    let unpaidActionable = 0;
    let loadedRevenue = 0;
    const sizeCounts: Record<string, number> = {};

    for (const order of orders) {
      counts[order.status] = (counts[order.status] ?? 0) + 1;
      const paymentStatus = order.payment_status ?? "paid";
      if (paymentStatus === "paid") paidCount += 1;
      if (paymentStatus !== "paid" && order.status !== "cancelled") {
        unpaidActionable += 1;
      }

      const amount = Number(order.total_amount ?? 0);
      if (Number.isFinite(amount)) loadedRevenue += amount;

      for (const item of order.order_items) {
        if (item.size) {
          sizeCounts[item.size] = (sizeCounts[item.size] ?? 0) + item.quantity;
        }
      }
    }

    const paidRatio =
      orders.length > 0 ? Math.round((paidCount / orders.length) * 100) : 100;

    return {
      counts,
      paidCount,
      paidRatio,
      unpaidActionable,
      loadedRevenue,
      sizeCounts,
    };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((order) => {
      const matchesStatus =
        statusFilter === "all" || order.status === statusFilter;
      const matchesSize =
        sizeFilter === "all" ||
        order.order_items.some((item) => item.size === sizeFilter);
      const matchesQuery =
        !q ||
        order.id.toLowerCase().includes(q) ||
        (order.customer_name ?? "").toLowerCase().includes(q) ||
        (order.customer_email ?? "").toLowerCase().includes(q) ||
        order.order_items.some((item) =>
          item.product_name.toLowerCase().includes(q)
        );
      return matchesStatus && matchesSize && matchesQuery;
    });
  }, [orders, query, statusFilter, sizeFilter]);

  const activeOrder = useMemo(
    () => orders.find((o) => o.id === activeOrderId) ?? null,
    [orders, activeOrderId]
  );

  const allFilteredSelected =
    filteredOrders.length > 0 &&
    filteredOrders.every((o) => selectedIds.includes(o.id));

  function toggleSelectAll() {
    if (allFilteredSelected) {
      const filteredSet = new Set(filteredOrders.map((o) => o.id));
      setSelectedIds((prev) => prev.filter((id) => !filteredSet.has(id)));
    } else {
      setSelectedIds((prev) =>
        Array.from(new Set([...prev, ...filteredOrders.map((o) => o.id)]))
      );
    }
  }

  function toggleRowSelection(orderId: string) {
    setSelectedIds((prev) =>
      prev.includes(orderId)
        ? prev.filter((id) => id !== orderId)
        : [...prev, orderId]
    );
  }

  async function copyOrderId(orderId: string) {
    try {
      await navigator.clipboard.writeText(orderId);
      setCopiedId(orderId);
      window.setTimeout(() => {
        setCopiedId((curr) => (curr === orderId ? null : curr));
      }, 1500);
    } catch {
      setFeedback({ type: "error", text: "Could not copy order ID." });
    }
  }

  useEffect(() => {
    void refreshOrders();
  }, []);

  async function refreshOrders() {
    setRefreshing(true);
    setFeedback(null);

    const { data, error } = await supabase
      .from("orders")
      .select(
        "id, customer_name, total_amount:total, created_at, status, payment_status, payment_reference, order_items(product_name, quantity)"
      )
      .order("created_at", { ascending: false })
      .limit(20);

    if (error) {
      setFeedback({ type: "error", text: error.message });
    } else {
      setOrders((data ?? []) as RecentOrder[]);
      setSelectedIds([]);
      setFeedback({ type: "success", text: "Orders synced with Supabase." });
    }

    setRefreshing(false);
  }

  async function handleStatusChange(orderId: string, nextStatus: string) {
    const previousOrders = orders;
    setUpdatingId(orderId);
    setFeedback(null);

    setOrders((current) =>
      current.map((order) =>
        order.id === orderId ? { ...order, status: nextStatus } : order
      )
    );

    const { error } = await supabase
      .from("orders")
      .update({ status: nextStatus })
      .eq("id", orderId);

    if (error) {
      setOrders(previousOrders);
      setFeedback({ type: "error", text: error.message });
    } else {
      setFeedback({
        type: "success",
        text: `Order ${orderId.slice(0, 8)}… updated to ${nextStatus}.`,
      });
    }

    setUpdatingId(null);
  }

  async function handleBulkStatus(nextStatus: string) {
    const targets = orders.filter(
      (o) => selectedIds.includes(o.id) && canSelectStatus(o, nextStatus)
    );
    if (targets.length === 0) {
      setFeedback({
        type: "error",
        text: `None of the selected orders can move to ${nextStatus}.`,
      });
      return;
    }

    const previousOrders = orders;
    const targetIds = new Set(targets.map((t) => t.id));
    setBulkUpdating(true);
    setFeedback(null);

    setOrders((curr) =>
      curr.map((o) => (targetIds.has(o.id) ? { ...o, status: nextStatus } : o))
    );

    const { error } = await supabase
      .from("orders")
      .update({ status: nextStatus })
      .in("id", Array.from(targetIds));

    if (error) {
      setOrders(previousOrders);
      setFeedback({ type: "error", text: error.message });
    } else {
      setFeedback({
        type: "success",
        text: `Updated ${targets.length} order(s) to ${nextStatus}.`,
      });
      setSelectedIds([]);
    }

    setBulkUpdating(false);
  }

  function exportCsv() {
    const headers = [
      "id",
      "customer_name",
      "status",
      "payment_status",
      "total_amount",
      "items",
    ];
    const rows = filteredOrders.map((o) => [
      o.id,
      o.customer_name ?? "Customer",
      o.status,
      o.payment_status ?? "paid",
      o.total_amount ?? "",
      o.order_items
        .map(
          (i) =>
            `${i.quantity}x ${i.product_name}${i.size ? ` (${i.size})` : ""}`
        )
        .join(" | "),
    ]);

    const csv = [headers, ...rows]
      .map((row) =>
        row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(",")
      )
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `orders-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div
      style={{ colorScheme: isDark ? "dark" : "light" }}
      className={`mt-8 space-y-6 rounded-[2rem] p-4 transition-colors duration-300 sm:p-6 ${
        isDark
          ? "border border-white/10 bg-[#041526] text-[#d6ebf8] shadow-2xl"
          : "border border-black/5 bg-[#d7eefb]/60 text-[#06243d]"
      }`}
    >
      {/* Editorial Dark Pulse Strip */}
      <section
        className={`overflow-hidden rounded-3xl border p-6 shadow-lg ${
          isDark
            ? "border-[#7ec4f0]/35 bg-[#072a4a] text-[#d7eefb]"
            : "border-[#7ec4f0]/25 bg-[#072a4a] text-[#d7eefb]"
        }`}
      >
        <div className="grid gap-6 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-5">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[11px] uppercase tracking-[0.24em] text-[#7ec4f0]">
                Live Ops Pulse
              </p>

              {/* Light / Dark Mode Switch */}
              <div
                role="group"
                aria-label="Dashboard theme"
                className="inline-flex rounded-full border border-white/15 bg-black/35 p-0.5 text-[11px]"
              >
                {(["light", "dark"] as const).map((mode) => {
                  const active = theme === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => updateTheme(mode)}
                      className={`rounded-full px-3 py-1 font-medium capitalize transition ${
                        active
                          ? "bg-[#7ec4f0] text-[#041526]"
                          : "text-[#b9daf0] hover:text-white"
                      }`}
                    >
                      {mode}
                    </button>
                  );
                })}
              </div>
            </div>

            <h2 className="mt-2 font-serif text-2xl sm:text-3xl">
              {summary.paidRatio}% of loaded orders settled
            </h2>
            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#7ec4f0] to-emerald-400 transition-all duration-500"
                style={{ width: `${summary.paidRatio}%` }}
              />
            </div>
            <p className="mt-2.5 text-xs text-[#b9daf0]">
              {summary.unpaidActionable > 0
                ? `${summary.unpaidActionable} unpaid order(s) waiting on settlement before fulfillment.`
                : "No unpaid orders blocking fulfillment right now."}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:col-span-7">
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
              <p className="text-[11px] uppercase tracking-wider text-[#b7afa0]">
                Batch Volume
              </p>
              <p className="mt-1.5 font-mono text-xl font-semibold tabular-nums text-white">
                {formatMoney(summary.loadedRevenue)}
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
              <p className="text-[11px] uppercase tracking-wider text-[#b7afa0]">
                Pending Queue
              </p>
              <p className="mt-1.5 font-mono text-xl font-semibold tabular-nums text-amber-300">
                {summary.counts.pending ?? 0}
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
              <p className="text-[11px] uppercase tracking-wider text-[#b7afa0]">
                In Production
              </p>
              <p className="mt-1.5 font-mono text-xl font-semibold tabular-nums text-sky-300">
                {(summary.counts.processing ?? 0) + (summary.counts.ready ?? 0)}
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
              <p className="text-[11px] uppercase tracking-wider text-[#b7afa0]">
                2XL Demand
              </p>
              <p className="mt-1.5 font-mono text-xl font-semibold tabular-nums text-[#7ec4f0]">
                {summary.sizeCounts["2XL"] ?? 0}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Main Command Deck */}
      <section
        className={`rounded-3xl border p-6 transition-colors ${
          isDark
            ? "border-white/10 bg-[#072a4a] text-[#d6ebf8]"
            : "border-black/10 bg-[#e8f4fc] text-[#06243d] shadow-xs"
        }`}
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="font-serif text-2xl">Orders command deck</h2>
            <p
              className={`mt-1 text-xs ${
                isDark ? "text-[#8fb6d4]" : "text-[#3a5d78]"
              }`}
            >
              Showing {filteredOrders.length} of {orders.length} loaded · Press{" "}
              <kbd
                className={`rounded border px-1.5 py-0.5 text-[11px] ${
                  isDark
                    ? "border-white/15 bg-white/5 text-[#7ec4f0]"
                    : "border-black/15 bg-[#d7eefb] text-[#06243d]"
                }`}
              >
                /
              </kbd>{" "}
              to search · Click any row for drawer
            </p>
          </div>

          <div
            className={`flex flex-wrap items-center gap-2 rounded-2xl border p-1.5 ${
              isDark
                ? "border-white/10 bg-[#041526]"
                : "border-black/10 bg-[#e8f4fc]"
            }`}
          >
            <div className="relative">
              <input
                ref={searchInputRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search customer, item, ID..."
                className={`w-56 rounded-xl border px-3.5 py-2 pr-7 text-sm outline-none transition ${
                  isDark
                    ? "border-white/15 bg-[#0b3d66] text-[#d7eefb] placeholder:text-[#8fb6d4] focus:border-[#7ec4f0]"
                    : "border-black/10 bg-[#e8f4fc] text-[#06243d] focus:border-[#072a4a]"
                }`}
              />
              {query && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setQuery("")}
                  className={`absolute right-2 top-1/2 -translate-y-1/2 text-xs ${
                    isDark
                      ? "text-[#8fb6d4] hover:text-white"
                      : "text-[#3a5d78] hover:text-black"
                  }`}
                >
                  ×
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={exportCsv}
              className={`rounded-xl px-3.5 py-2 text-xs font-medium transition ${
                isDark
                  ? "bg-[#0b3d66] text-[#d6ebf8] hover:bg-[#7ec4f0] hover:text-[#041526]"
                  : "bg-[#e8f4fc] text-[#06243d] hover:bg-[#072a4a] hover:text-white"
              }`}
            >
              Export CSV
            </button>

            <button
              type="button"
              onClick={() => void refreshOrders()}
              disabled={refreshing}
              className={`rounded-xl px-3.5 py-2 text-xs font-medium transition disabled:opacity-50 ${
                isDark
                  ? "bg-[#0b3d66] text-[#d6ebf8] hover:bg-[#7ec4f0] hover:text-[#041526]"
                  : "bg-[#e8f4fc] text-[#06243d] hover:bg-[#072a4a] hover:text-white"
              }`}
            >
              {refreshing ? "Syncing..." : "Refresh"}
            </button>

            <Link
              href="/admin/orders"
              className={`rounded-xl px-4 py-2 text-xs font-medium transition ${
                isDark
                  ? "bg-[#7ec4f0] text-[#041526] hover:bg-[#a9d8f6]"
                  : "bg-[#072a4a] text-[#d7eefb] hover:bg-[#0a4a86]"
              }`}
            >
              Full orders view
            </Link>
          </div>
        </div>

        {/* Status & Size Filter Pills */}
        <div
          className={`mt-4 flex flex-col gap-3 border-t pt-4 md:flex-row md:items-center md:justify-between ${
            isDark ? "border-white/10" : "border-black/5"
          }`}
        >
          <div className="flex flex-wrap gap-1.5">
            {(["all", ...STATUS_OPTIONS] as const).map((status) => {
              const active = statusFilter === status;
              const meta = STATUS_META[status];
              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs capitalize transition ${
                    active
                      ? isDark
                        ? "bg-[#7ec4f0] font-semibold text-[#041526]"
                        : "bg-[#072a4a] text-[#d7eefb] shadow-xs"
                      : isDark
                        ? "bg-white/[0.06] text-[#b9daf0] hover:bg-[#e8f4fc]/[0.12] hover:text-white"
                        : "bg-[#d7eefb] text-[#2f5270] hover:bg-[#c5e3f5] hover:text-[#06243d]"
                  }`}
                >
                  {status !== "all" && meta && (
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        active
                          ? isDark
                            ? "bg-[#041526]"
                            : "bg-[#7ec4f0]"
                          : meta.dot
                      }`}
                    />
                  )}
                  <span>{status}</span>
                  <span
                    className={`rounded-full px-1.5 text-[10px] tabular-nums ${
                      active
                        ? isDark
                          ? "bg-black/15 text-[#041526]"
                          : "bg-white/15 text-white"
                        : isDark
                          ? "bg-white/10 text-[#b9daf0]"
                          : "bg-black/5 text-[#2f5270]"
                    }`}
                  >
                    {summary.counts[status] ?? 0}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`mr-1 text-[11px] uppercase tracking-wider ${
                isDark ? "text-[#8fb6d4]" : "text-[#5b8fb3]"
              }`}
            >
              Size
            </span>
            {(["all", ...SIZE_OPTIONS] as const).map((sz) => {
              const active = sizeFilter === sz;
              return (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setSizeFilter(sz)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                    active
                      ? "bg-[#7ec4f0] text-[#041526]"
                      : isDark
                        ? "border border-white/10 bg-[#0b3d66] text-[#b9daf0] hover:border-white/25"
                        : "border border-black/10 bg-[#e8f4fc] text-[#2f5270] hover:border-black/25"
                  }`}
                >
                  {sz === "all" ? "All" : sz}
                </button>
              );
            })}
          </div>
        </div>

        {/* Bulk Bar */}
        {selectedIds.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#7ec4f0]/40 bg-[#072a4a] px-4 py-3 text-sm text-[#d7eefb]">
            <span className="font-medium">
              <span className="font-mono text-[#7ec4f0]">
                {selectedIds.length}
              </span>{" "}
              order(s) selected
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {(["processing", "ready", "shipped", "delivered"] as const).map(
                (nextStatus) => (
                  <button
                    key={nextStatus}
                    type="button"
                    disabled={bulkUpdating}
                    onClick={() => void handleBulkStatus(nextStatus)}
                    className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs capitalize transition hover:bg-[#7ec4f0] hover:text-[#072a4a] disabled:opacity-50"
                  >
                    Mark {nextStatus}
                  </button>
                )
              )}
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="px-2 py-1 text-xs text-[#7ec4f0] underline underline-offset-4"
              >
                Clear
              </button>
            </div>
          </div>
        )}

        {feedback && (
          <p
            role="status"
            className={`mt-4 rounded-2xl px-4 py-2.5 text-sm ${
              feedback.type === "error"
                ? isDark
                  ? "border border-rose-400/30 bg-rose-500/15 text-rose-200"
                  : "border border-rose-200 bg-rose-50 text-rose-800"
                : isDark
                  ? "border border-emerald-400/30 bg-emerald-500/15 text-emerald-200"
                  : "border border-emerald-200 bg-emerald-50 text-emerald-800"
            }`}
          >
            {feedback.text}
          </p>
        )}

        {/* Table */}
        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead>
              <tr
                className={`border-b text-[11px] uppercase tracking-wider ${
                  isDark
                    ? "border-white/10 text-[#8fb6d4]"
                    : "border-black/10 text-[#3a5d78]"
                }`}
              >
                <th className="w-10 py-3">
                  <input
                    type="checkbox"
                    aria-label="Select all visible orders"
                    checked={allFilteredSelected}
                    onChange={toggleSelectAll}
                    className="rounded border-black/25"
                  />
                </th>
                <th className="py-3 font-medium">Order</th>
                <th className="py-3 font-medium">Customer</th>
                <th className="py-3 font-medium">Items</th>
                <th className="py-3 font-medium">Total</th>
                <th className="py-3 font-medium">Payment</th>
                <th className="py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody
              className={`divide-y ${
                isDark ? "divide-white/5" : "divide-black/5"
              }`}
            >
              {filteredOrders.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className={`py-12 text-center ${
                      isDark ? "text-[#8fb6d4]" : "text-[#3a5d78]"
                    }`}
                  >
                    No orders match your current filters.
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => {
                  const paymentStatus = order.payment_status ?? "paid";
                  const meta = STATUS_META[order.status] ?? STATUS_META.pending;

                  return (
                    <tr
                      key={order.id}
                      onClick={() => setActiveOrderId(order.id)}
                      className={`group cursor-pointer border-l-4 ${meta.border} transition hover:-translate-y-[1px] ${
                        isDark
                          ? "hover:bg-white/[0.04]"
                          : "hover:bg-[#faf7f1] hover:shadow-xs"
                      }`}
                    >
                      <td
                        className="py-4 pl-2"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="checkbox"
                          aria-label={`Select order ${order.id}`}
                          checked={selectedIds.includes(order.id)}
                          onChange={() => toggleRowSelection(order.id)}
                          className="rounded border-black/25"
                        />
                      </td>
                      <td
                        className="py-4 font-mono text-xs"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => void copyOrderId(order.id)}
                          title="Copy full order ID"
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 transition ${
                            isDark
                              ? "border-white/10 bg-white/[0.06] text-[#d6ebf8] hover:border-[#7ec4f0]/40 hover:bg-[#e8f4fc]/[0.12]"
                              : "border-black/10 bg-[#d7eefb] text-[#06243d] group-hover:border-black/20 hover:bg-[#c5e3f5]"
                          }`}
                        >
                          <span>{order.id.slice(0, 8)}…</span>
                          <span
                            className={`text-[10px] ${
                              isDark ? "text-[#8fb6d4]" : "text-[#3a5d78]"
                            }`}
                          >
                            {copiedId === order.id ? "Copied" : "Copy"}
                          </span>
                        </button>
                      </td>
                      <td className="py-4">
                        <div
                          className={`font-medium ${
                            isDark ? "text-[#d7eefb]" : "text-[#072a4a]"
                          }`}
                        >
                          {order.customer_name || "Customer"}
                        </div>
                        {order.customer_email && (
                          <div
                            className={`text-xs ${
                              isDark ? "text-[#8fb6d4]" : "text-[#3a5d78]"
                            }`}
                          >
                            {order.customer_email}
                          </div>
                        )}
                      </td>
                      <td className="max-w-xs py-4">
                        <div className="flex flex-wrap gap-1.5">
                          {order.order_items.map((item, idx) => (
                            <span
                              key={`${item.product_name}-${idx}`}
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs ${
                                isDark
                                  ? "bg-white/[0.07] text-[#d6ebf8]"
                                  : "bg-[#e8f4fc] text-stone-700"
                              }`}
                            >
                              <span className="font-medium">
                                {item.quantity}×
                              </span>
                              <span>{item.product_name}</span>
                              {item.size && (
                                <span className="rounded bg-[#072a4a] px-1.5 py-0.2 text-[10px] font-semibold text-[#7ec4f0]">
                                  {item.size}
                                </span>
                              )}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-4 font-mono text-xs font-semibold tabular-nums">
                        {formatMoney(order.total_amount)}
                      </td>
                      <td className="py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs capitalize ${
                            paymentStatus === "paid"
                              ? isDark
                                ? "bg-emerald-500/15 text-emerald-200"
                                : "bg-emerald-50 text-emerald-800"
                              : paymentStatus === "failed"
                                ? isDark
                                  ? "bg-rose-500/15 text-rose-200"
                                  : "bg-rose-50 text-rose-800"
                                : isDark
                                  ? "bg-amber-500/15 text-amber-200"
                                  : "bg-amber-50 text-amber-800"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              paymentStatus === "paid"
                                ? "bg-emerald-500"
                                : paymentStatus === "failed"
                                  ? "bg-rose-500"
                                  : "bg-amber-500"
                            }`}
                          />
                          {paymentStatus}
                        </span>
                      </td>
                      <td
                        className="py-4 pr-2"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <select
                          aria-label={`Status for order ${order.id}`}
                          value={order.status}
                          disabled={updatingId === order.id}
                          onChange={(e) =>
                            void handleStatusChange(order.id, e.target.value)
                          }
                          className={`rounded-full border px-3 py-1.5 text-xs font-medium capitalize outline-none transition disabled:opacity-50 ${
                            isDark ? meta.darkPill : meta.lightPill
                          }`}
                        >
                          {STATUS_OPTIONS.filter((status) =>
                            canSelectStatus(order, status)
                          ).map((status) => (
                            <option
                              key={status}
                              value={status}
                              className={
                                isDark
                                  ? "bg-[#072a4a] text-[#d7eefb]"
                                  : "bg-[#e8f4fc] text-[#06243d]"
                              }
                            >
                              {status}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Slide-Over Order Drawer */}
      {activeOrder && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-[2px]"
          onClick={() => setActiveOrderId(null)}
        >
          <aside
            aria-label="Order details"
            className={`flex h-full w-full max-w-md flex-col justify-between p-6 shadow-2xl ${
              isDark
                ? "border-l border-white/10 bg-[#041526] text-[#d6ebf8]"
                : "bg-[#d7eefb] text-[#06243d]"
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="overflow-y-auto pr-1">
              <div
                className={`flex items-start justify-between gap-4 border-b pb-4 ${
                  isDark ? "border-white/10" : "border-black/10"
                }`}
              >
                <div>
                  <p className="text-[11px] uppercase tracking-[0.22em] text-[#7ec4f0]">
                    Order Dossier
                  </p>
                  <h3 className="mt-1 font-serif text-2xl">
                    {activeOrder.customer_name || "Customer"}
                  </h3>
                  <p
                    className={`mt-1 break-all font-mono text-xs ${
                      isDark ? "text-[#8fb6d4]" : "text-[#3a5d78]"
                    }`}
                  >
                    {activeOrder.id}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveOrderId(null)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                    isDark
                      ? "border-white/15 bg-white/5 text-[#d6ebf8] hover:bg-[#7ec4f0] hover:text-[#041526]"
                      : "border-black/15 bg-[#e8f4fc] hover:bg-[#072a4a] hover:text-white"
                  }`}
                >
                  Close
                </button>
              </div>

              {/* Fulfillment Stepper */}
              <div
                className={`mt-5 rounded-2xl border p-4 ${
                  isDark
                    ? "border-white/10 bg-[#0b3d66]"
                    : "border-black/10 bg-[#e8f4fc]"
                }`}
              >
                <p
                  className={`text-[11px] uppercase tracking-wider ${
                    isDark ? "text-[#8fb6d4]" : "text-[#3a5d78]"
                  }`}
                >
                  Fulfillment pipeline
                </p>
                <div className="mt-3 grid grid-cols-5 gap-1.5">
                  {PIPELINE_STEPS.map((step, index) => {
                    const currentIdx = PIPELINE_STEPS.indexOf(
                      activeOrder.status as (typeof PIPELINE_STEPS)[number]
                    );
                    const reached =
                      activeOrder.status !== "cancelled" &&
                      currentIdx >= index;
                    return (
                      <div key={step} className="text-center">
                        <div
                          className={`h-1.5 rounded-full ${
                            reached
                              ? "bg-[#7ec4f0]"
                              : isDark
                                ? "bg-white/10"
                                : "bg-black/10"
                          }`}
                        />
                        <span
                          className={`mt-1.5 block text-[10px] capitalize ${
                            reached
                              ? isDark
                                ? "font-semibold text-[#7ec4f0]"
                                : "font-semibold text-[#072a4a]"
                              : isDark
                                ? "text-[#8fb6d4]"
                                : "text-[#5b8fb3]"
                          }`}
                        >
                          {step}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <dl
                className={`mt-4 space-y-2.5 rounded-2xl border p-4 text-sm ${
                  isDark
                    ? "border-white/10 bg-[#0b3d66]"
                    : "border-black/10 bg-[#e8f4fc]"
                }`}
              >
                <div className="flex justify-between gap-4">
                  <dt className={isDark ? "text-[#8fb6d4]" : "text-[#3a5d78]"}>
                    Total
                  </dt>
                  <dd className="font-mono font-semibold">
                    {formatMoney(activeOrder.total_amount)}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className={isDark ? "text-[#8fb6d4]" : "text-[#3a5d78]"}>
                    Payment
                  </dt>
                  <dd className="capitalize">
                    {activeOrder.payment_status ?? "paid"}
                  </dd>
                </div>
                {activeOrder.payment_reference && (
                  <div className="flex justify-between gap-4">
                    <dt
                      className={isDark ? "text-[#8fb6d4]" : "text-[#3a5d78]"}
                    >
                      Reference
                    </dt>
                    <dd className="break-all font-mono text-xs">
                      {activeOrder.payment_reference}
                    </dd>
                  </div>
                )}
              </dl>

              <div
                className={`mt-4 rounded-2xl border p-4 ${
                  isDark
                    ? "border-white/10 bg-[#0b3d66]"
                    : "border-black/10 bg-[#e8f4fc]"
                }`}
              >
                <h4
                  className={`text-[11px] font-medium uppercase tracking-wider ${
                    isDark ? "text-[#8fb6d4]" : "text-[#3a5d78]"
                  }`}
                >
                  Line items
                </h4>
                <ul
                  className={`mt-3 divide-y text-sm ${
                    isDark ? "divide-white/10" : "divide-black/5"
                  }`}
                >
                  {activeOrder.order_items.map((item, idx) => (
                    <li
                      key={`${item.product_name}-${idx}`}
                      className="flex items-center justify-between gap-3 py-2.5"
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`h-11 w-11 shrink-0 overflow-hidden rounded-xl border ${
                            isDark
                              ? "border-white/10 bg-[#041526]"
                              : "border-black/10 bg-[#d7eefb]"
                          }`}
                        >
                          <img
                            src={item.image_url || "/logo.jpeg"}
                            alt={item.product_name}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div>
                          <div className="font-medium">
                            {item.quantity} × {item.product_name}
                          </div>
                          {item.size && (
                            <div
                              className={`text-xs ${
                                isDark ? "text-[#8fb6d4]" : "text-[#3a5d78]"
                              }`}
                            >
                              Size {item.size}
                            </div>
                          )}
                        </div>
                      </div>
                      {item.size && (
                        <span className="rounded-md bg-[#072a4a] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#7ec4f0]">
                          {item.size}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div
              className={`mt-4 flex items-center justify-between gap-3 border-t pt-4 ${
                isDark ? "border-white/10" : "border-black/10"
              }`}
            >
              <Link
                href="/admin/orders"
                className="text-sm underline underline-offset-4"
              >
                Full orders view
              </Link>
              <button
                type="button"
                onClick={() => void copyOrderId(activeOrder.id)}
                className={`rounded-full px-4 py-2 text-xs font-medium transition ${
                  isDark
                    ? "bg-[#7ec4f0] text-[#041526] hover:bg-[#a9d8f6]"
                    : "bg-[#072a4a] text-[#d7eefb] hover:bg-[#0a4a86]"
                }`}
              >
                {copiedId === activeOrder.id ? "Copied ID" : "Copy ID"}
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}