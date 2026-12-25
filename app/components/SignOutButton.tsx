"use client";

import { useState } from "react";
import { createBrowserClient } from "@supabase/ssr";

export function SignOutButton() {
  const [loading, setLoading] = useState(false);

  async function handleSignOut() {
    setLoading(true);
    try {
      const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

      if (url && key) {
        const supabase = createBrowserClient(url, key);
        await supabase.auth.signOut({ scope: "local" }).catch(() => {});
      }

      await fetch("/api/auth/signout", { method: "POST" }).catch(() => {});
    } finally {
      window.location.replace("/account");
    }
  }

  return (
    <button
      type="button"
      onClick={handleSignOut}
      disabled={loading}
      className="rounded-full border border-[#29251f]/20 px-4 py-1.5 text-sm text-[#29251f] disabled:opacity-50"
    >
      {loading ? "Signing out..." : "Sign out"}
    </button>
  );
}