"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { careGuideFor } from "@/lib/wave3";

export function Wave3OrderExtras({
  orderId,
  status,
  items,
  proofUrl,
}: {
  orderId: string;
  status: string;
  items: Array<{ product_id: string | null; product_name: string }>;
  proofUrl?: string | null;
}) {
  const [message, setMessage] = useState("");
  const [fabric, setFabric] = useState<string | null>(null);

  useEffect(() => {
    const id = items.find((item) => item.product_id)?.product_id;
    if (!id) return;
    void supabase.from("products").select("fabric, care_instructions").eq("id", id).maybeSingle().then(({ data }) => {
      setFabric(data?.care_instructions || data?.fabric || null);
    });
  }, [items]);

  async function sendFit(productId: string, fit: string) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { error } = await supabase.from("fit_feedback").upsert({
      user_id: user.id,
      order_id: orderId,
      product_id: productId,
      fit,
    });
    setMessage(error ? "Could not save fit feedback." : "Thanks — fit meter updated.");
  }

  return (
    <div className="space-y-4">
      {proofUrl && status === "delivered" && (
        <section className="rounded-2xl bg-[#e8f4fc] p-5">
          <h2 className="font-serif text-xl">Delivery proof</h2>
          <img src={proofUrl} alt="Delivery proof" className="mt-3 max-h-64 rounded-2xl object-cover" />
        </section>
      )}
      {status === "delivered" && (
        <section className="rounded-2xl bg-[#e8f4fc] p-5 text-sm">
          <h2 className="font-serif text-xl">How did it fit?</h2>
          {items.filter((item) => item.product_id).map((item) => (
            <div key={item.product_id} className="mt-3">
              <p>{item.product_name}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {[
                  ["runs_small", "Runs small"],
                  ["true_to_size", "True to size"],
                  ["runs_large", "Runs large"],
                ].map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => item.product_id && void sendFit(item.product_id, value)}
                    className="rounded-full border px-3 py-1"
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          ))}
          {message && <p className="mt-2">{message}</p>}
        </section>
      )}
      {status === "delivered" && (
        <section className="invoice-sheet rounded-2xl bg-white p-5 text-sm">
          <h2 className="font-serif text-xl">Care & warranty card</h2>
          <p className="mt-2">{careGuideFor(fabric)}</p>
          <p className="mt-2">MARS & CO. warranty covers manufacturing faults for 30 days after delivery in Ghana.</p>
          <button type="button" onClick={() => window.print()} className="mt-3 underline print-hidden">Print care card</button>
        </section>
      )}
    </div>
  );
}
