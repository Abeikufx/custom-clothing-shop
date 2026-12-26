"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type DashboardDestination = {
  href: string;
  label: string;
};

const signInDestination: DashboardDestination = {
  href: "/account",
  label: "Sign in",
};

export default function DashboardLink() {
  const [destination, setDestination] = useState(signInDestination);

  useEffect(() => {
    let active = true;

    async function resolveDestination(userId: string | null) {
      if (!userId) {
        if (active) setDestination(signInDestination);
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", userId)
        .maybeSingle();

      if (active) {
        setDestination(
          ["admin", "owner", "super_admin", "manager", "fulfilment", "support"].includes(profile?.role ?? "")
            ? { href: "/admin", label: "Admin dashboard" }
            : { href: "/dashboard", label: "Dashboard" }
        );
      }
    }

    void supabase.auth.getUser().then(({ data: { user } }) =>
      resolveDestination(user?.id ?? null)
    );

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      void resolveDestination(session?.user.id ?? null);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  return (
    <Link
      href={destination.href}
      className="text-sm underline underline-offset-4"
    >
      {destination.label}
    </Link>
  );
}
