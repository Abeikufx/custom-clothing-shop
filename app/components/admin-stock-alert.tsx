"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { RecentOrder } from "./admin-dashboard-client";
import {
  computeSizeDemandAlerts,
  fetchLowStockProducts,
  type LowStockProduct,
} from "./stock-alerts";

export function AdminStockAlerts({
  orders,
  activeSizeFilter,
  onSelectSize,
}: {
  orders: RecentOrder[];
  activeSizeFilter: string;
  onSelectSize: (size: string) => void;
}) {
  const [lowStock, setLowStock] = useState<LowStockProduct[]>([]);
  const [soldOutCount, setSoldOutCount] = useState(0);

  const demand = useMemo(() => computeSizeDemandAlerts(orders), [orders]);

  useEffect(() => {
    let active = true;
    void fetchLowStockProducts().then((res) => {
      if (!active) return;
      setLowStock(res.items);
      setSoldOutCount(res.soldOutCount);
    });
    return () => {
      active = false;
    };
  }, [orders.length]);

  const hasAlerts =
    demand.highDemandSizes.length > 0 || lowStock.length > 0;

  if (!hasAlerts) {
    return (
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-400/20 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-200">
        <span>Inventory &amp; size demand look balanced across active orders.</span>
        <Link href="/admin/products" className="underline underline-offset-4">
          Check catalog
        </Link>
      </div>
    );
  }

  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-400/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-100">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-semibold uppercase tracking-wider text-[#e6cb95]">
          Alerts
        </span>

        {demand.highDemandSizes.map(({ size, units }) => {
          const isSelected = activeSizeFilter === size;
          return (
            <button
              key={size}
              type="button"
              onClick={() => onSelectSize(isSelected ? "all" : size)}
              className={`rounded-full border px-3 py-1 font-mono transition ${
                isSelected
                  ? "border-[#c8a96e] bg-[#c8a96e] font-semibold text-[#141812]"
                  : "border-amber-300/30 bg-black/25 text-amber-100 hover:border-[#c8a96e]"
              }`}
            >
              {size}: {units} active units
            </button>
          );
        })}

        {lowStock.length > 0 && (
          <span className="rounded-full border border-rose-400/30 bg-rose-500/15 px-3 py-1 text-rose-200">
            {soldOutCount > 0 ? `${soldOutCount} sold out · ` : ""}
            {lowStock.length} low stock (≤ 3)
          </span>
        )}
      </div>

      <Link
        href="/admin/products"
        className="font-medium text-[#e6cb95] underline underline-offset-4 hover:text-white"
      >
        Restock products
      </Link>
    </div>
  );
}