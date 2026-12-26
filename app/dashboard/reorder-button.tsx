"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatPriceGhs, saveShoppingBag, useShoppingBag, type BagItem } from "@/lib/shopping-bag";
import { supabase } from "@/lib/supabase";

type Props = {
  order: {
    delivery_notes: string | null;
    order_items: { product_id: string | null; product_name: string; quantity: number }[];
  };
};

export function ReorderButton({ order }: Props) {
  const router = useRouter();
  const { items: bag } = useShoppingBag();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function reorder() {
    setBusy(true);
    setMessage("");

    const ids = order.order_items.map((i) => i.product_id).filter((id): id is string => Boolean(id));
    const { data, error } = await supabase
      .from("products")
      .select("id, name, category, price, image_url")
      .in("id", ids)
      .eq("is_active", true);

    if (error) {
      setMessage("Could not reorder. Please try again.");
      setBusy(false);
      return;
    }

    const sizeLines = (order.delivery_notes ?? "").replace(/\r/g, "").split("\n\n")[0].split("\n");
    const added: BagItem[] = [];
    let skipped = 0;

    for (const item of order.order_items) {
      const product = data?.find((p) => p.id === item.product_id);
      let found = 0;

      if (product) {
        for (const line of sizeLines) {
          const match = line.match(/^- (.+?) \S+ size (2XL|XL|S|M|L)(?: \S+ (\d+))?$/);
          if (!match || match[1] !== item.product_name) continue;
          for (let n = 0; n < Number(match[3] ?? 1); n++) {
            added.push({
              productId: product.id,
              name: product.name,
              category: product.category || "MARS & CO.",
              price: formatPriceGhs(Number(product.price)),
              priceValue: Number(product.price),
              size: match[2] as BagItem["size"],
              image: product.image_url ?? undefined,
            });
            found++;
          }
        }
      }

      if (found < item.quantity) skipped += item.quantity - found;
    }

    if (added.length) saveShoppingBag([...bag, ...added]);

    if (added.length && !skipped) {
      router.push("/bag");
      return;
    }

    setMessage(
      added.length
        ? "Added what we could. " + skipped + " item(s) are unavailable or have no saved size."
        : "These items are unavailable or have no saved size. Please add them from the shop."
    );
    setBusy(false);
  }

  return (
    <div className="mt-4">
      <button type="button" onClick={() => void reorder()} disabled={busy} className="rounded-full bg-[#0d6e8a] px-5 py-2.5 text-sm text-white disabled:opacity-60">
        {busy ? "Adding..." : "Reorder these items"}
      </button>
      {message && <p className="mt-2 text-sm text-stone-600">{message}</p>}
    </div>
  );
}
