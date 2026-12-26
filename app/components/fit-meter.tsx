"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export function FitMeter({ productId }: { productId: string }) {
  const [meter, setMeter] = useState({ runs_small: 0, true_to_size: 0, runs_large: 0, total: 0 });

  useEffect(() => {
    void supabase.rpc("fit_meter", { p_product_id: productId }).then(({ data }) => {
      if (data && typeof data === "object") {
        setMeter(data as typeof meter);
      }
    });
  }, [productId]);

  if (!meter.total) {
    return <p className="mt-3 text-xs text-[#2f5270]">Fit meter fills in after delivered Ghana orders share feedback.</p>;
  }

  const pct = (value: number) => Math.round((value / meter.total) * 100);

  return (
    <div className="mt-4 rounded-2xl bg-white p-4 text-sm">
      <p className="font-medium">Live fit meter</p>
      <p className="mt-1 text-xs text-[#2f5270]">{meter.total} delivered-order votes</p>
      <ul className="mt-2 space-y-1">
        <li>Runs small · {pct(meter.runs_small)}%</li>
        <li>True to size · {pct(meter.true_to_size)}%</li>
        <li>Runs large · {pct(meter.runs_large)}%</li>
      </ul>
    </div>
  );
}
