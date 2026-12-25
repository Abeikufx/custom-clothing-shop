import { supabase } from "@/lib/supabase";
import type { RecentOrder } from "./admin-dashboard-client";

export type LowStockProduct = {
  id: string;
  name: string;
  stock_quantity: number;
};

export type DemandAlert = {
  topSize: string | null;
  topSizeUnits: number;
  highDemandSizes: Array<{ size: string; units: number }>;
  lowStockProducts: LowStockProduct[];
  soldOutCount: number;
};

const ACTIVE_DEMAND_STATUSES = new Set(["pending", "processing", "ready"]);
const LOW_STOCK_THRESHOLD = 3;

export function computeSizeDemandAlerts(orders: RecentOrder[]) {
  const totals: Record<string, number> = {};

  for (const order of orders) {
    if (!ACTIVE_DEMAND_STATUSES.has(order.status)) continue;
    for (const item of order.order_items ?? []) {
      if (!item.size) continue;
      totals[item.size] = (totals[item.size] ?? 0) + (item.quantity || 1);
    }
  }

  const ranked = Object.entries(totals)
    .map(([size, units]) => ({ size, units }))
    .sort((a, b) => b.units - a.units);

  return {
    topSize: ranked[0]?.size ?? null,
    topSizeUnits: ranked[0]?.units ?? 0,
    highDemandSizes: ranked.filter((entry) => entry.units >= 5),
  };
}

export async function fetchLowStockProducts(): Promise<{
  items: LowStockProduct[];
  soldOutCount: number;
}> {
  const { data, error } = await supabase
    .from("products")
    .select("id, name, stock_quantity")
    .lte("stock_quantity", LOW_STOCK_THRESHOLD)
    .order("stock_quantity", { ascending: true })
    .limit(12);

  if (error || !data) {
    return { items: [], soldOutCount: 0 };
  }

  const items = (data as LowStockProduct[]).filter(
    (row) => typeof row.stock_quantity === "number"
  );
  const soldOutCount = items.filter((row) => row.stock_quantity <= 0).length;

  return { items, soldOutCount };
}