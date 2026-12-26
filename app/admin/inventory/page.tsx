"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { isMissingColumnError, isMissingRelationError } from "@/lib/schema-fallback";

type Product = {
  id: string;
  name: string;
  stock_quantity?: number | null;
  stock_by_size?: Record<string, number> | null;
  is_active: boolean;
};

type Blank = {
  id: string;
  garment_type: string;
  gsm: number;
  colour: string;
  size: string;
  supplier: string;
  quantity: number;
  reorder_point: number;
};

export default function InventoryPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [blanks, setBlanks] = useState<Blank[]>([]);
  const [threshold, setThreshold] = useState(5);
  const [message, setMessage] = useState("");

  async function load() {
    const settings = await supabase.from("store_settings").select("low_stock_threshold").eq("id", 1).maybeSingle();
    if (!settings.error && settings.data?.low_stock_threshold != null) {
      setThreshold(Number(settings.data.low_stock_threshold));
    }
    const { data, error } = await supabase
      .from("products")
      .select("id, name, stock_quantity, stock_by_size, is_active")
      .order("name");
    if (error) {
      setMessage(isMissingColumnError(error) ? "Inventory columns appear after the Stage 3 migration." : error.message);
      return;
    }
    setProducts((data ?? []) as Product[]);
    const blankRows = await supabase.from("blank_garment_stock").select("*").order("garment_type");
    if (!blankRows.error) setBlanks((blankRows.data ?? []) as Blank[]);
  }

  useEffect(() => {
    let active = true;
    async function loadInventory() {
      const settings = await supabase.from("store_settings").select("low_stock_threshold").eq("id", 1).maybeSingle();
      if (!active) return;
      if (!settings.error && settings.data?.low_stock_threshold != null) {
        setThreshold(Number(settings.data.low_stock_threshold));
      }
      const { data, error } = await supabase
        .from("products")
        .select("id, name, stock_quantity, stock_by_size, is_active")
        .order("name");
      if (!active) return;
      if (error) {
        setMessage(isMissingColumnError(error) ? "Inventory columns appear after the Stage 3 migration." : error.message);
        return;
      }
      setProducts((data ?? []) as Product[]);
      const blankRows = await supabase.from("blank_garment_stock").select("*").order("garment_type");
      if (!active) return;
      if (!blankRows.error) setBlanks((blankRows.data ?? []) as Blank[]);
    }
    void loadInventory();
    return () => {
      active = false;
    };
  }, []);

  async function saveStock(product: Product, value: string) {
    const stock = Number(value);
    const { error } = await supabase.from("products").update({ stock_quantity: stock }).eq("id", product.id);
    setMessage(error ? "Could not update stock." : "Stock updated.");
    await load();
  }

  async function saveSizeStock(product: Product, size: string, value: string) {
    const next = { ...(product.stock_by_size ?? {}), [size]: Number(value) };
    const { error } = await supabase.from("products").update({ stock_by_size: next }).eq("id", product.id);
    setMessage(error ? "Could not update size stock." : "Size stock updated.");
    await load();
  }

  async function saveThreshold() {
    const { error } = await supabase.from("store_settings").upsert({ id: 1, low_stock_threshold: threshold });
    setMessage(error && isMissingRelationError(error) ? "Threshold saved locally until migration." : error ? "Could not save threshold." : "Threshold saved.");
    window.localStorage.setItem("mars-low-stock-threshold", String(threshold));
  }

  const low = products.flatMap((product) => {
    const rows: Array<{ id: string; label: string; stock: number }> = [];
    if (typeof product.stock_quantity === "number" && product.stock_quantity <= threshold) {
      rows.push({ id: product.id, label: product.name, stock: product.stock_quantity });
    }
    for (const [size, stock] of Object.entries(product.stock_by_size ?? {})) {
      if (Number(stock) <= threshold) {
        rows.push({ id: `${product.id}-${size}`, label: `${product.name} · ${size}`, stock: Number(stock) });
      }
    }
    return rows;
  });

  return (
    <main className="sea-page min-h-screen px-4 py-8 text-[#06243d] sm:px-6">
      <div className="mx-auto max-w-5xl">
        <h1 className="font-serif text-4xl">Inventory</h1>
        <section className="mt-6 rounded-2xl bg-white p-4">
          <h2 className="font-serif text-2xl">Blank garment stock</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {blanks.map((blank) => (
              <li key={blank.id} className={blank.quantity <= blank.reorder_point ? "text-red-700" : ""}>
                {blank.garment_type} · {blank.gsm} GSM · {blank.colour} · {blank.size} · {blank.supplier} · {blank.quantity} left
                {blank.quantity <= blank.reorder_point ? " · reorder" : ""}
                <input
                  type="number"
                  defaultValue={blank.quantity}
                  onBlur={(event) => {
                    void supabase.from("blank_garment_stock").update({ quantity: Number(event.target.value), updated_at: new Date().toISOString() }).eq("id", blank.id).then(() => load());
                  }}
                  className="ml-2 w-20 rounded-lg border px-2 py-1"
                />
              </li>
            ))}
            {blanks.length === 0 && <li>Blank stock appears after the Wave 3 migration.</li>}
          </ul>
        </section>
        <div className="mt-4 flex flex-wrap items-end gap-3 rounded-2xl bg-[#e8f4fc] p-4">
          <label className="text-sm">Low-stock threshold
            <input type="number" min={0} value={threshold} onChange={(event) => setThreshold(Number(event.target.value))} className="mt-1 block rounded-xl border px-3 py-2" />
          </label>
          <button type="button" onClick={() => void saveThreshold()} className="rounded-full bg-[#0d5ea8] px-4 py-2 text-sm text-white">Save threshold</button>
          <span className="rounded-full bg-[#072a4a] px-3 py-1 text-xs text-white">{low.length} low-stock alerts</span>
        </div>
        {message && <p className="mt-3 text-sm">{message}</p>}
        <section className="mt-6 rounded-2xl bg-white p-4">
          <h2 className="font-serif text-2xl">Low-stock alerts</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {low.map((item) => (
              <li key={item.id}>{item.label} · {item.stock} left</li>
            ))}
            {low.length === 0 && <li>No items are at or below the threshold.</li>}
          </ul>
        </section>
        <ul className="mt-6 space-y-3">
          {products.map((product) => (
            <li key={product.id} className="rounded-2xl bg-[#e8f4fc] p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span>{product.name} {product.is_active ? "" : "(unpublished)"}</span>
                <label className="text-sm">Stock
                  <input
                    type="number"
                    defaultValue={product.stock_quantity ?? 0}
                    onBlur={(event) => void saveStock(product, event.target.value)}
                    className="ml-2 w-24 rounded-xl border px-3 py-2"
                  />
                </label>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {["S", "M", "L", "XL", "2XL"].map((size) => (
                  <label key={size} className="text-xs">
                    {size}
                    <input
                      type="number"
                      defaultValue={product.stock_by_size?.[size] ?? ""}
                      onBlur={(event) => void saveSizeStock(product, size, event.target.value)}
                      className="ml-1 w-16 rounded-lg border px-2 py-1"
                    />
                  </label>
                ))}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
