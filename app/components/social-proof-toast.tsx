"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

const KEY = "mars-social-proof-seen";

export function SocialProofToast() {
  const [toast, setToast] = useState<{ city: string; product_name: string } | null>(null);

  useEffect(() => {
    try {
      if (window.sessionStorage.getItem(KEY) === "1") return;
    } catch {
      return;
    }
    const timer = window.setTimeout(() => {
      void supabase.rpc("recent_social_proof").then(({ data }) => {
        const rows = (data ?? []) as Array<{ city: string; product_name: string }>;
        const row = rows[0] ?? { city: "Accra", product_name: "a coastal piece" };
        setToast(row);
        try {
          window.sessionStorage.setItem(KEY, "1");
        } catch {
          // Ignore storage failures.
        }
      });
    }, 8000);
    return () => window.clearTimeout(timer);
  }, []);

  if (!toast) return null;

  return (
    <div className="fixed bottom-24 left-3 z-40 max-w-xs rounded-2xl bg-white p-3 text-sm text-[#06243d] shadow-lg sm:bottom-6">
      <p>
        Someone in {toast.city} just ordered {toast.product_name}.
      </p>
      <button type="button" onClick={() => setToast(null)} className="mt-2 text-xs underline">
        Dismiss
      </button>
    </div>
  );
}
