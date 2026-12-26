"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { isStaffRole } from "@/lib/staff";

export function AdminGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    async function check() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return router.replace("/account");

      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();
      if (!isStaffRole(profile?.role)) return router.replace("/dashboard");

      setAllowed(true);
    }
    void check();
  }, [router]);

  if (!allowed) {
    return (
      <p className="sea-page min-h-screen p-8 text-[#06243d]">Checking access...</p>
    );
  }
  return <>{children}</>;
}
