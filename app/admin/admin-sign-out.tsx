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
      className="ml-auto rounded-full bg-[#1a73c7] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#4aa3e0]"
    >
      Sign out
    </button>
  );
}
