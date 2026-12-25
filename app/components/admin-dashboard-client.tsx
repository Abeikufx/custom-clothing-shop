"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";

export type RecentOrderItem = {
  product_name: string;
  quantity: number;
  size?: string | null;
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

const STATUS_OPTIONS = [
  "pending",
  "processing",
  "ready",
  "shipped",
  "delivered",
  "cancelled",
] as const;

const FULFILLMENT_STATUSES = new Set([
  "processing",
  "ready",
  "shipped",
  "delivered",
]);

const STATUS_STYLES: Record<string, string> = {
  pending: "bg-amber-50 text-amber-800 border-amber-200",
  processing: "bg-sky-50 text-sky-800 border-sky-200",
  ready: "bg-indigo-50 text-indigo-800 border-indigo-200",
  shipped: "bg-purple-50 text-purple-800 border-purple-200",
  delivered: "bg-emerald-50 text-emerald-800 border-emerald-200",
  cancelled: "bg-rose-50 text-rose-800 border-rose-200",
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
  return Number.isFinite(num) ? `GHS ${num.toFixed(2)}` : String(value);
}

export function AdminDashboardClient({
  initialOrders,
}: {
  initialOrders: RecentOrder[];
}) {
  const [orders, setOrders] = useState<RecentOrder[]>(initialOrders);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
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

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { all: orders.length };
    for (const status of STATUS_OPTIONS) counts[status] = 0;
    for (const order of orders) {
      counts[order.status] = (counts[order.status] ?? 0) + 1;
    }
    return counts;
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((order) => {
      const matchesStatus =
        statusFilter === "all" || order.status === statusFilter;
      const matchesQuery =
        !q ||
        order.id.toLowerCase().includes(q) ||
        (order.customer_name ?? "").toLowerCase().includes(q) ||
        (order.customer_email ?? "").toLowerCase().includes(q) ||
        order.order_items.some((item) =>
          item.product_name.toLowerCase().includes(q)
        );
      return matchesStatus && matchesQuery;
    });
  }, [orders, query, statusFilter]);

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

  async function refreshOrders() {
    setRefreshing(true);
    setFeedback(null);

    const { data, error } = await supabase
      .from("orders")
      .select(
        "id, customer_name, customer_email, total_amount, created_at, status, payment_status, payment_reference, order_items(product_name, quantity, size)"
      )
      .order("created_at", { ascending: false })
      .limit(15);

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
    <section className="mt-8 rounded-3xl border border-black/10 bg-white p-6 shadow-xs">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="font-serif text-2xl">Recent orders</h2>
          <p className="mt-1 text-xs text-stone-500">
            Showing {filteredOrders.length} of {orders.length} loaded · Press{" "}
            <kbd className="rounded border border-black/15 bg-[#f7f3eb] px-1.5 py-0.5 text-[11px]">
              /
            </kbd>{" "}
            to search
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <input
              ref={searchInputRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search customer, item, or ID..."
              className="w-60 rounded-full border border-black/15 bg-[#faf8f4] px-4 py-2 pr-8 text-sm outline-none transition focus:border-[#343d30] focus:bg-white"
            />
            {query && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-stone-500 hover:text-black"
              >
                ×
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={exportCsv}
            className="rounded-full border border-black/15 px-3.5 py-2 text-xs font-medium transition hover:bg-[#f7f3eb]"
          >
            Export CSV
          </button>

          <button
            type="button"
            onClick={() => void refreshOrders()}
            disabled={refreshing}
            className="rounded-full border border-black/15 px-3.5 py-2 text-xs font-medium transition hover:bg-[#f7f3eb] disabled:opacity-50"
          >
            {refreshing ? "Syncing..." : "Refresh"}
          </button>

          <Link
            href="/admin/orders"
            className="rounded-full bg-[#343d30] px-4 py-2 text-xs font-medium text-white transition hover:bg-[#252c22]"
          >
            Full orders view
          </Link>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {(["all", ...STATUS_OPTIONS] as const).map((status) => {
          const active = statusFilter === status;
          return (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs capitalize transition ${
                active
                  ? "bg-[#29251f] text-white"
                  : "bg-[#f7f3eb] text-[#6b655c] hover:bg-[#eee8dd] hover:text-[#29251f]"
              }`}
            >
              <span>{status}</span>
              <span
                className={`rounded-full px-1.5 py-0.2 text-[10px] ${
                  active ? "bg-white/20 text-white" : "bg-black/5 text-stone-600"
                }`}
              >
                {statusCounts[status] ?? 0}
              </span>
            </button>
          );
        })}
      </div>

      {selectedIds.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#343d30]/20 bg-[#f7f3eb] px-4 py-3 text-sm">
          <span className="font-medium">
            {selectedIds.length} order(s) selected
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {(["processing", "ready", "shipped", "delivered"] as const).map(
              (nextStatus) => (
                <button
                  key={nextStatus}
                  type="button"
                  disabled={bulkUpdating}
                  onClick={() => void handleBulkStatus(nextStatus)}
                  className="rounded-full bg-white px-3 py-1 text-xs capitalize shadow-2xs transition hover:bg-[#29251f] hover:text-white disabled:opacity-50"
                >
                  Mark {nextStatus}
                </button>
              )
            )}
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="px-2 py-1 text-xs text-stone-600 underline underline-offset-4"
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
              ? "bg-red-50 text-red-700"
              : "bg-emerald-50 text-emerald-800"
          }`}
        >
          {feedback.text}
        </p>
      )}

      <div className="mt-5 overflow-x-auto">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead>
            <tr className="border-b border-black/10 text-xs uppercase tracking-wider text-stone-500">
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
          <tbody>
            {filteredOrders.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-10 text-center text-stone-500">
                  No orders match your current filter.
                </td>
              </tr>
            ) : (
              filteredOrders.map((order) => {
                const paymentStatus = order.payment_status ?? "paid";
                const badgeStyle =
                  STATUS_STYLES[order.status] ??
                  "bg-stone-100 text-stone-700 border-stone-200";

                return (
                  <tr
                    key={order.id}
                    onClick={() => setActiveOrderId(order.id)}
                    className="cursor-pointer border-b border-black/5 transition hover:bg-[#faf8f4] last:border-0"
                  >
                    <td
                      className="py-4"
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
                        className="inline-flex items-center gap-1.5 rounded-md bg-[#f7f3eb] px-2 py-1 hover:bg-[#ece6da]"
                      >
                        <span>{order.id.slice(0, 8)}…</span>
                        <span className="text-[10px] text-stone-500">
                          {copiedId === order.id ? "Copied" : "Copy"}
                        </span>
                      </button>
                    </td>
                    <td className="py-4">
                      <div className="font-medium">
                        {order.customer_name || "Customer"}
                      </div>
                      {order.customer_email && (
                        <div className="text-xs text-stone-500">
                          {order.customer_email}
                        </div>
                      )}
                    </td>
                    <td className="max-w-xs py-4 text-stone-700">
                      {order.order_items
                        .map(
                          (item) =>
                            `${item.quantity} × ${item.product_name}${
                              item.size ? ` (${item.size})` : ""
                            }`
                        )
                        .join(", ")}
                    </td>
                    <td className="py-4 font-medium">
                      {formatMoney(order.total_amount)}
                    </td>
                    <td className="py-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs capitalize ${
                          paymentStatus === "paid"
                            ? "bg-emerald-50 text-emerald-700"
                            : paymentStatus === "failed"
                              ? "bg-rose-50 text-rose-700"
                              : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {paymentStatus}
                      </span>
                    </td>
                    <td
                      className="py-4"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <select
                        aria-label={`Status for order ${order.id}`}
                        value={order.status}
                        disabled={updatingId === order.id}
                        onChange={(e) =>
                          void handleStatusChange(order.id, e.target.value)
                        }
                        className={`rounded-full border px-3 py-1.5 text-xs font-medium capitalize outline-none disabled:opacity-50 ${badgeStyle}`}
                      >
                        {STATUS_OPTIONS.filter((status) =>
                          canSelectStatus(order, status)
                        ).map((status) => (
                          <option key={status} value={status}>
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

      {activeOrder && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/35 backdrop-blur-[1px]"
          onClick={() => setActiveOrderId(null)}
        >
          <aside
            aria-label="Order details"
            className="flex h-full w-full max-w-md flex-col justify-between bg-[#f7f3eb] p-6 text-[#29251f] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <div className="flex items-start justify-between gap-4 border-b border-black/10 pb-4">
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-[#806d53]">
                    Order details
                  </p>
                  <h3 className="mt-1 font-serif text-2xl">
                    {activeOrder.customer_name || "Customer"}
                  </h3>
                  <p className="mt-1 break-all font-mono text-xs text-stone-500">
                    {activeOrder.id}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveOrderId(null)}
                  className="rounded-full border border-black/15 bg-white px-3 py-1 text-xs"
                >
                  Close
                </button>
              </div>

              <dl className="mt-5 space-y-3 rounded-2xl bg-white p-4 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-stone-500">Total</dt>
                  <dd className="font-medium">
                    {formatMoney(activeOrder.total_amount)}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-stone-500">Payment</dt>
                  <dd className="capitalize">
                    {activeOrder.payment_status ?? "paid"}
                  </dd>
                </div>
                {activeOrder.payment_reference && (
                  <div className="flex justify-between gap-4">
                    <dt className="text-stone-500">Reference</dt>
                    <dd className="break-all font-mono text-xs">
                      {activeOrder.payment_reference}
                    </dd>
                  </div>
                )}
              </dl>

              <div className="mt-5 rounded-2xl bg-white p-4">
                <h4 className="text-xs font-medium uppercase tracking-wider text-stone-500">
                  Line items
                </h4>
                <ul className="mt-3 divide-y divide-black/5 text-sm">
                  {activeOrder.order_items.map((item, idx) => (
                    <li
                      key={`${item.product_name}-${idx}`}
                      className="flex items-center justify-between py-2.5"
                    >
                      <span>
                        {item.quantity} × {item.product_name}
                      </span>
                      {item.size && (
                        <span className="rounded-full bg-[#f7f3eb] px-2.5 py-0.5 text-xs font-medium">
                          {item.size}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-black/10 pt-4">
              <Link
                href="/admin/orders"
                className="text-sm underline underline-offset-4"
              >
                Open in full orders view
              </Link>
              <button
                type="button"
                onClick={() => void copyOrderId(activeOrder.id)}
                className="rounded-full bg-[#343d30] px-4 py-2 text-xs font-medium text-white"
              >
                {copiedId === activeOrder.id ? "Copied ID" : "Copy ID"}
              </button>
            </div>
          </aside>
        </div>
      )}
    </section>
  );
}