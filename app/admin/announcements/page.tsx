"use client";

import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "@/lib/supabase";
import { isMissingColumnError, isMissingRelationError } from "@/lib/schema-fallback";

export default function AdminAnnouncementsPage() {
  const [message, setMessage] = useState("");
  const [href, setHref] = useState("/delivery-returns");
  const [active, setActive] = useState(true);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      const { data, error: loadError } = await supabase
        .from("store_settings")
        .select("announcement_message, announcement_href, announcement_active")
        .eq("id", 1)
        .maybeSingle();
      if (loadError) {
        setError(
          isMissingRelationError(loadError) || isMissingColumnError(loadError)
            ? "Apply the Wave 1 migration to manage the live announcement bar."
            : loadError.message
        );
        return;
      }
      setMessage(data?.announcement_message ?? "");
      setHref(data?.announcement_href ?? "/delivery-returns");
      setActive(data?.announcement_active ?? true);
    }
    void load();
  }, []);

  async function save(event: FormEvent) {
    event.preventDefault();
    setError("");
    setNotice("");
    const { error: saveError } = await supabase
      .from("store_settings")
      .update({
        announcement_message: message.trim(),
        announcement_href: href.trim() || "/delivery-returns",
        announcement_active: active,
        updated_at: new Date().toISOString(),
      })
      .eq("id", 1);
    if (saveError) {
      setError(saveError.message);
      return;
    }
    setNotice("Announcement bar updated.");
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="font-serif text-4xl">Announcement bar</h1>
      <p className="mt-2 text-sm text-[#2f5270]">Update the live storefront message, link, and visibility.</p>
      <form onSubmit={(event) => void save(event)} className="mt-6 space-y-4 rounded-2xl bg-[#e8f4fc] p-5">
        <label className="block text-sm">
          Message
          <textarea value={message} onChange={(event) => setMessage(event.target.value)} className="mt-2 w-full rounded-xl border px-3 py-2" rows={3} />
        </label>
        <label className="block text-sm">
          Link
          <input value={href} onChange={(event) => setHref(event.target.value)} className="mt-2 w-full rounded-xl border px-3 py-2" />
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={active} onChange={(event) => setActive(event.target.checked)} />
          Show announcement bar
        </label>
        <button type="submit" className="rounded-full bg-[#0d5ea8] px-5 py-2.5 text-sm text-white">Save announcement</button>
        {notice && <p className="text-sm text-green-700">{notice}</p>}
        {error && <p className="text-sm text-red-700">{error}</p>}
      </form>
    </main>
  );
}
