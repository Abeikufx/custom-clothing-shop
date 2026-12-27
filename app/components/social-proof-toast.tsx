"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { supabase } from "@/lib/supabase";

const KEY = "mars-social-proof-seen";

export function SocialProofToast() {
  const pathname = usePathname();
  const onHome = pathname === "/";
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

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 9000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  if (!toast) return null;

  return (
    <div
      data-social-proof-toast
      data-home-toast={onHome ? "" : undefined}
      className={`fixed left-1/2 z-[45] flex w-[min(22rem,calc(100%-1.5rem))] -translate-x-1/2 items-start justify-between gap-3 rounded-2xl bg-white px-3 py-2.5 text-sm text-[#06243d] shadow-lg ${
        onHome
          ? "top-36 md:bottom-20 md:top-auto"
          : "bottom-[4.75rem] md:bottom-20"
      }`}
    >
      <p className="min-w-0 flex-1 text-xs leading-5 sm:text-sm">
        Someone in {toast.city} just ordered {toast.product_name}.
      </p>
      <button type="button" onClick={() => setToast(null)} className="min-h-11 shrink-0 px-1 text-xs underline sm:min-h-0">
        Dismiss
      </button>
    </div>
  );
}
