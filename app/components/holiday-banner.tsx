"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export function HolidayBanner() {
  const [notice, setNotice] = useState<{ message: string; days: number } | null>(null);

  useEffect(() => {
    let active = true;
    void supabase.rpc("public_storefront_flags").then(({ data }) => {
      if (!active || !data || typeof data !== "object") return;
      const flags = data as { holiday_mode?: boolean; holiday_message?: string; holiday_lead_days?: number };
      if (flags.holiday_mode) {
        setNotice({
          message: flags.holiday_message || "Studio holiday: processing takes a little longer across Ghana.",
          days: Number(flags.holiday_lead_days || 0),
        });
      }
    });
    return () => {
      active = false;
    };
  }, []);

  if (!notice) return null;

  return (
    <div className="border-b border-[#7ec4f0]/30 bg-[#0d5ea8] px-4 py-2 text-center text-xs text-white">
      {notice.message}
      {notice.days > 0 ? ` Add ${notice.days} extra processing day${notice.days === 1 ? "" : "s"} for Ghana delivery.` : ""}
    </div>
  );
}
