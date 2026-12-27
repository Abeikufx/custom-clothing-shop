"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export function InboxBell() {
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    async function check() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return setUnread(0);
      const { count } = await supabase
        .from("inbox_messages")
        .select("id", { count: "exact", head: true })
        .is("read_at", null);
      setUnread(count ?? 0);
    }
    void check();
    const timer = window.setInterval(check, 20000);
    window.addEventListener("focus", check);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", check);
    };
  }, []);

  if (!unread) return null;
  return (
    <Link href="/inbox" role="status" className="fixed bottom-20 right-4 z-50 rounded-full bg-[#b3261e] px-5 py-3 text-sm font-semibold text-white shadow-lg">
      🔔 {unread} new
    </Link>
  );
}
