"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export function AdminGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    async function check() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return router.replace("/account?next=/admin&reason=account");

      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();
      if (profile?.role !== "admin") return router.replace("/dashboard");

      setAllowed(true);
    }
    void check();
  }, [router]);

  if (!allowed) return <p className="p-8">Checking access...</p>;
  return <>{children}</>;
}
