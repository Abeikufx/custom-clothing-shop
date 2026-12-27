"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { DEFAULT_HOMEPAGE_SECTIONS, normalizeHomepageSections, type HomepageSection } from "@/lib/homepage";
import { DEFAULT_CAMPAIGN, type Campaign } from "@/lib/campaign";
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
  const [campaign, setCampaign] = useState<Campaign>(DEFAULT_CAMPAIGN);
  const [campaignReady, setCampaignReady] = useState(false);
  const [events, setEvents] = useState<WebhookEvent[]>([]);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [holidayMode, setHolidayMode] = useState(false);
  const [holidayMessage, setHolidayMessage] = useState("Studio holiday: processing takes a little longer across Ghana.");
  const [holidayLead, setHolidayLead] = useState(3);
  const [smsFallback, setSmsFallback] = useState(false);

  useEffect(() => {
    async function load() {
      const [settingsResult, webhook] = await Promise.all([
        supabase.from("store_settings").select("homepage_sections, holiday_mode, holiday_message, holiday_lead_days, sms_fallback_enabled").eq("id", 1).maybeSingle(),
        supabase.from("webhook_events").select("id, event_name, reference, status, error_message, created_at").order("created_at", { ascending: false }).limit(20),
      ]);
      let data = settingsResult.data as {
        homepage_sections?: unknown;
        holiday_mode?: boolean;
        holiday_message?: string;
        holiday_lead_days?: number;
        sms_fallback_enabled?: boolean;
      } | null;
      let settingsError = settingsResult.error;
      if (settingsError && isMissingColumnError(settingsError)) {
        const fallback = await supabase.from("store_settings").select("homepage_sections").eq("id", 1).maybeSingle();
        data = fallback.data;
        settingsError = fallback.error;
      }
      if (settingsError) {
        setError(
          isMissingRelationError(settingsError) || isMissingColumnError(settingsError)
            ? "Apply the Wave 2 migration to manage homepage sections."
            : settingsError.message
        );
      } else {
        setSections(normalizeHomepageSections(data?.homepage_sections));
        setHolidayMode(Boolean((data as { holiday_mode?: boolean } | null)?.holiday_mode));
        setHolidayMessage((data as { holiday_message?: string } | null)?.holiday_message || "Studio holiday: processing takes a little longer across Ghana.");
        setHolidayLead(Number((data as { holiday_lead_days?: number } | null)?.holiday_lead_days ?? 3));
        setSmsFallback(Boolean((data as { sms_fallback_enabled?: boolean } | null)?.sms_fallback_enabled));
      }
      if (!webhook.error) setEvents((webhook.data ?? []) as WebhookEvent[]);
    }
    void load();
    void supabase.from("store_settings").select("campaign").eq("id", 1).maybeSingle().then(({ data, error: loadError }) => {
      if (loadError) return setError("Campaign banner: " + loadError.message);
      setCampaign({ ...DEFAULT_CAMPAIGN, ...(data?.campaign as Partial<Campaign>) });
      setCampaignReady(true);
    });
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

  async function saveCampaign() {
    setError("");
    setNotice("");
    const { error: saveError } = await supabase
      .from("store_settings")
      .update({ campaign, homepage_sections: sections, updated_at: new Date().toISOString() })
      .eq("id", 1);
    if (saveError) return setError(saveError.message);
    await logAdminAction("update_campaign_banner", "store_settings", "1");
    setNotice("Campaign banner saved.");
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
        <section className="mt-6 rounded-3xl bg-white p-5">
          <h2 className="font-serif text-2xl">Campaign banner</h2>
          <label className="mt-3 flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={sections.find((s) => s.id === "hero")?.visible ?? true}
              onChange={(event) =>
                setSections((current) => current.map((s) => (s.id === "hero" ? { ...s, visible: event.target.checked } : s)))
              }
            />
            Show on homepage
          </label>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {([
              ["eyebrow", "Small heading"],
              ["title", "Title"],
              ["subtitle", "Description"],
              ["ctaLabel", "Button text"],
              ["ctaHref", "Button link, e.g. /collection"],
              ["image", "Image link"],
              ["video", "Video link (MP4, optional)"],
            ] as const).map(([key, label]) => (
              <label key={key} className="text-sm">
                {label}
                <input
                  value={campaign[key]}
                  onChange={(event) => setCampaign({ ...campaign, [key]: event.target.value })}
                  className="mt-1 block w-full rounded-xl border px-4 py-3"
                />
              </label>
            ))}
          </div>
          <button type="button" disabled={!campaignReady} onClick={() => void saveCampaign()} className="mt-4 rounded-full bg-[#0d5ea8] px-5 py-2.5 text-sm text-white disabled:opacity-60">
            Save campaign
          </button>
        </section>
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
          <h2 className="font-serif text-2xl">Holiday and SMS fallback</h2>
          <label className="mt-3 flex items-center gap-2 text-sm">
            <input type="checkbox" checked={holidayMode} onChange={(event) => setHolidayMode(event.target.checked)} />
            Holiday / studio closure mode
          </label>
          <input value={holidayMessage} onChange={(event) => setHolidayMessage(event.target.value)} className="mt-3 w-full rounded-xl border px-4 py-3 text-sm" />
          <label className="mt-3 block text-sm">Extra processing days
            <input type="number" min={0} value={holidayLead} onChange={(event) => setHolidayLead(Number(event.target.value))} className="mt-1 block rounded-xl border px-3 py-2" />
          </label>
          <label className="mt-3 flex items-center gap-2 text-sm">
            <input type="checkbox" checked={smsFallback} onChange={(event) => setSmsFallback(event.target.checked)} />
            Enable SMS fallback beside WhatsApp shipping updates
          </label>
          <button
            type="button"
            className="mt-4 rounded-full bg-[#072a4a] px-5 py-2.5 text-sm text-white"
            onClick={() => {
              void supabase.from("store_settings").update({
                holiday_mode: holidayMode,
                holiday_message: holidayMessage,
                holiday_lead_days: holidayLead,
                sms_fallback_enabled: smsFallback,
                updated_at: new Date().toISOString(),
              }).eq("id", 1).then(({ error: saveError }) => {
                setNotice(saveError ? saveError.message : "Holiday and SMS settings saved.");
              });
            }}
          >
            Save holiday settings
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
