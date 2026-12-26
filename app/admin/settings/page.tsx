"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { DEFAULT_HOMEPAGE_SECTIONS, normalizeHomepageSections, type HomepageSection } from "@/lib/homepage";
import { logAdminAction } from "@/lib/audit";
import { isMissingColumnError, isMissingRelationError } from "@/lib/schema-fallback";

type WebhookEvent = {
  id: string;
  event_name: string | null;
  reference: string | null;
  status: string;
  error_message: string | null;
  created_at: string;
};

export default function AdminSettingsPage() {
  const [sections, setSections] = useState<HomepageSection[]>(DEFAULT_HOMEPAGE_SECTIONS);
  const [events, setEvents] = useState<WebhookEvent[]>([]);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      const [{ data, error: settingsError }, webhook] = await Promise.all([
        supabase.from("store_settings").select("homepage_sections").eq("id", 1).maybeSingle(),
        supabase.from("webhook_events").select("id, event_name, reference, status, error_message, created_at").order("created_at", { ascending: false }).limit(20),
      ]);
      if (settingsError) {
        setError(
          isMissingRelationError(settingsError) || isMissingColumnError(settingsError)
            ? "Apply the Wave 2 migration to manage homepage sections."
            : settingsError.message
        );
      } else {
        setSections(normalizeHomepageSections(data?.homepage_sections));
      }
      if (!webhook.error) setEvents((webhook.data ?? []) as WebhookEvent[]);
    }
    void load();
  }, []);

  async function save() {
    const { error: saveError } = await supabase
      .from("store_settings")
      .update({ homepage_sections: sections, updated_at: new Date().toISOString() })
      .eq("id", 1);
    if (saveError) {
      setError(saveError.message);
      return;
    }
    await logAdminAction("update_homepage_sections", "store_settings", "1");
    setNotice("Homepage sections saved.");
  }

  function move(index: number, direction: -1 | 1) {
    const next = [...sections];
    const target = index + direction;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    setSections(next.map((section, order) => ({ ...section, order: order + 1 })));
  }

  async function replay(event: WebhookEvent) {
    const response = await fetch("/api/paystack/replay", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eventId: event.id, reference: event.reference }),
    });
    const result = await response.json();
    setNotice(response.ok ? "Webhook replayed." : result.error || "Replay failed.");
  }

  return (
    <main className="sea-page min-h-screen px-4 py-8 text-[#06243d]">
      <div className="mx-auto max-w-5xl">
        <h1 className="font-serif text-4xl">Store settings</h1>
        {error && <p className="mt-3 text-sm text-red-700">{error}</p>}
        {notice && <p className="mt-3 text-sm text-[#0f6b5c]">{notice}</p>}
        <section className="mt-6 rounded-3xl bg-[#e8f4fc] p-5">
          <h2 className="font-serif text-2xl">Homepage sections</h2>
          <ul className="mt-4 space-y-2">
            {sections.map((section, index) => (
              <li key={section.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white px-4 py-3 text-sm">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={section.visible}
                    onChange={(event) =>
                      setSections((current) =>
                        current.map((item) =>
                          item.id === section.id ? { ...item, visible: event.target.checked } : item
                        )
                      )
                    }
                  />
                  {section.label}
                </label>
                <span className="flex gap-2">
                  <button type="button" onClick={() => move(index, -1)} className="underline">Up</button>
                  <button type="button" onClick={() => move(index, 1)} className="underline">Down</button>
                </span>
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => void save()} className="mt-4 rounded-full bg-[#0d5ea8] px-5 py-2.5 text-sm text-white">
            Save homepage
          </button>
        </section>
        <section className="mt-6 rounded-3xl bg-white p-5">
          <h2 className="font-serif text-2xl">Paystack webhook replay</h2>
          <ul className="mt-4 space-y-3 text-sm">
            {events.map((event) => (
              <li key={event.id} className="rounded-2xl bg-[#e8f4fc] p-4">
                <p>{event.event_name || "event"} · {event.reference || "no reference"} · {event.status}</p>
                {event.error_message && <p className="text-red-700">{event.error_message}</p>}
                {event.status === "failed" && (
                  <button type="button" onClick={() => void replay(event)} className="mt-2 underline">
                    Replay failed event
                  </button>
                )}
              </li>
            ))}
            {events.length === 0 && <li>No webhook events logged yet.</li>}
          </ul>
        </section>
      </div>
    </main>
  );
}
