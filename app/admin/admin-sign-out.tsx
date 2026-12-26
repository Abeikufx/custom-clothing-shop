"use client";

import { supabase } from "@/lib/supabase";

export function AdminSignOut() {
  async function signOut() {
    const { error } = await supabase.auth.signOut();
    if (!error) window.location.href = "/";
  }

  return (
    <button
      type="button"
      onClick={signOut}
      className="ml-auto rounded-full bg-[#b46e4d] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#9d5d3f]"
    >
      Sign out
    </button>
  );
}
