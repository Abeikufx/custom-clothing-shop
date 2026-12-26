"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { isOwnerRole, STAFF_ROLES } from "@/lib/staff";

type Profile = { id: string; name: string; role: string };

export default function StaffPage() {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [role, setRole] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const me = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
      if (!active) return;
      setRole(me.data?.role ?? "");
      const { data } = await supabase.from("profiles").select("id, name, role").order("name");
      if (active) setProfiles((data ?? []) as Profile[]);
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  async function updateRole(id: string, nextRole: string) {
    const { error } = await supabase.rpc("set_staff_role", { p_user_id: id, p_role: nextRole });
    if (error) {
      const fallback = await supabase.from("profiles").update({ role: nextRole }).eq("id", id);
      setMessage(fallback.error ? "Could not update that role. Apply the Stage 3 migration." : "Role updated.");
    } else {
      setMessage("Role updated.");
    }
    const { data } = await supabase.from("profiles").select("id, name, role").order("name");
    setProfiles((data ?? []) as Profile[]);
  }

  if (role && !isOwnerRole(role)) {
    return <main className="p-8">Only owners can manage staff roles.</main>;
  }

  return (
    <main className="sea-page min-h-screen px-4 py-8 text-[#06243d]">
      <div className="mx-auto max-w-4xl">
        <h1 className="font-serif text-4xl">Staff roles</h1>
        <p className="mt-2 text-sm">Existing `admin` accounts keep full owner access.</p>
        {message && <p className="mt-3 text-sm">{message}</p>}
        <ul className="mt-6 space-y-3">
          {profiles.map((profile) => (
            <li key={profile.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#e8f4fc] p-4">
              <span>{profile.name}</span>
              <select value={profile.role} onChange={(event) => void updateRole(profile.id, event.target.value)} className="rounded-xl border px-3 py-2 text-sm">
                <option value="customer">customer</option>
                {STAFF_ROLES.map((item) => <option key={item}>{item}</option>)}
              </select>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
