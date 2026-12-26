"use client";

import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "@/lib/supabase";

export type OrderNote = {
  id: string;
  order_id: string;
  body: string;
  created_at: string;
};

export type OrderActivityEntry = {
  id: string;
  order_id: string;
  event_type: string;
  from_status?: string | null;
  to_status?: string | null;
  summary: string;
  created_at: string;
};

export async function recordOrderActivity(params: {
  orderId: string;
  eventType: "status_change" | "bulk_status_change" | "note_added";
  summary: string;
  fromStatus?: string | null;
  toStatus?: string | null;
}) {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { error } = await supabase.from("order_activity_log").insert({
    order_id: params.orderId,
    actor_id: user?.id ?? null,
    event_type: params.eventType,
    from_status: params.fromStatus ?? null,
    to_status: params.toStatus ?? null,
    summary: params.summary,
  });

  if (error) {
    console.error("Failed to record order activity:", error.message);
  }
}

function formatTimestamp(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function OrderDossierTimeline({
  orderId,
  isDark,
  activityRefreshKey = 0,
}: {
  orderId: string;
  isDark: boolean;
  activityRefreshKey?: number;
}) {
  const [notes, setNotes] = useState<OrderNote[]>([]);
  const [activity, setActivity] = useState<OrderActivityEntry[]>([]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadTimeline() {
      setLoading(true);
      setErrorMsg(null);

      const [notesRes, activityRes] = await Promise.all([
        supabase
          .from("order_notes")
          .select("id, order_id, body, created_at")
          .eq("order_id", orderId)
          .order("created_at", { ascending: false })
          .limit(30),
        supabase
          .from("order_activity_log")
          .select("id, order_id, event_type, from_status, to_status, summary, created_at")
          .eq("order_id", orderId)
          .order("created_at", { ascending: false })
          .limit(40),
      ]);

      if (!active) return;

      if (notesRes.error || activityRes.error) {
        setErrorMsg(
          notesRes.error?.message ??
            activityRes.error?.message ??
            "Could not load order timeline."
        );
      } else {
        setNotes((notesRes.data ?? []) as OrderNote[]);
        setActivity((activityRes.data ?? []) as OrderActivityEntry[]);
      }
      setLoading(false);
    }

    void loadTimeline();
    return () => {
      active = false;
    };
  }, [orderId, activityRefreshKey]);

  async function handleAddNote(e: FormEvent) {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || saving) return;

    setSaving(true);
    setErrorMsg(null);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    const { data, error } = await supabase
      .from("order_notes")
      .insert({
        order_id: orderId,
        author_id: user?.id ?? null,
        body: trimmed,
      })
      .select("id, order_id, body, created_at")
      .single();

    if (error) {
      setErrorMsg(error.message);
      setSaving(false);
      return;
    }

    await recordOrderActivity({
      orderId,
      eventType: "note_added",
      summary: `Note added: "${trimmed.slice(0, 72)}${trimmed.length > 72 ? "…" : ""}"`,
    });

    setNotes((prev) => [data as OrderNote, ...prev]);
    setDraft("");
    setSaving(false);

    const { data: refreshedActivity } = await supabase
      .from("order_activity_log")
      .select("id, order_id, event_type, from_status, to_status, summary, created_at")
      .eq("order_id", orderId)
      .order("created_at", { ascending: false })
      .limit(40);

    if (refreshedActivity) {
      setActivity(refreshedActivity as OrderActivityEntry[]);
    }
  }

  return (
    <div className="mt-4 space-y-4">
      <div
        className={`rounded-2xl border p-4 ${
          isDark
            ? "border-white/10 bg-[#0b3d66]"
            : "border-black/10 bg-[#e8f4fc]"
        }`}
      >
        <h4
          className={`text-[11px] font-medium uppercase tracking-wider ${
            isDark ? "text-[#8fb6d4]" : "text-[#3a5d78]"
          }`}
        >
          Internal fulfillment notes
        </h4>

        <form onSubmit={(e) => void handleAddNote(e)} className="mt-3 space-y-2">
          <textarea
            rows={2}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Add sizing check, courier reference, or packing note..."
            className={`w-full rounded-xl border px-3 py-2 text-xs outline-none transition ${
              isDark
                ? "border-white/15 bg-[#041526] text-[#d6ebf8] placeholder:text-[#8fb6d4] focus:border-[#7ec4f0]"
                : "border-black/15 bg-[#e8f4fc] text-[#06243d] focus:border-[#072a4a]"
            }`}
          />
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving || !draft.trim()}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition disabled:opacity-50 ${
                isDark
                  ? "bg-[#7ec4f0] text-[#041526] hover:bg-[#a9d8f6]"
                  : "bg-[#072a4a] text-[#d7eefb] hover:bg-[#0a4a86]"
              }`}
            >
              {saving ? "Saving..." : "Save note"}
            </button>
          </div>
        </form>

        {errorMsg && (
          <p className="mt-2 text-xs text-rose-400">{errorMsg}</p>
        )}

        {loading ? (
          <p
            className={`mt-3 text-xs ${
              isDark ? "text-[#8fb6d4]" : "text-[#3a5d78]"
            }`}
          >
            Loading notes...
          </p>
        ) : notes.length === 0 ? (
          <p
            className={`mt-3 text-xs ${
              isDark ? "text-[#8fb6d4]" : "text-[#5b8fb3]"
            }`}
          >
            No internal notes yet.
          </p>
        ) : (
          <ul
            className={`mt-3 divide-y text-xs ${
              isDark ? "divide-white/10" : "divide-black/5"
            }`}
          >
            {notes.map((note) => (
              <li key={note.id} className="py-2.5">
                <p className="whitespace-pre-wrap leading-relaxed">{note.body}</p>
                <span
                  className={`mt-1 block font-mono text-[10px] ${
                    isDark ? "text-[#8fb6d4]" : "text-[#5b8fb3]"
                  }`}
                >
                  {formatTimestamp(note.created_at)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div
        className={`rounded-2xl border p-4 ${
          isDark
            ? "border-white/10 bg-[#0b3d66]"
            : "border-black/10 bg-[#e8f4fc]"
        }`}
      >
        <h4
          className={`text-[11px] font-medium uppercase tracking-wider ${
            isDark ? "text-[#8fb6d4]" : "text-[#3a5d78]"
          }`}
        >
          Activity log
        </h4>

        {loading ? (
          <p
            className={`mt-3 text-xs ${
              isDark ? "text-[#8fb6d4]" : "text-[#3a5d78]"
            }`}
          >
            Loading activity...
          </p>
        ) : activity.length === 0 ? (
          <p
            className={`mt-3 text-xs ${
              isDark ? "text-[#8fb6d4]" : "text-[#5b8fb3]"
            }`}
          >
            No status or note events recorded yet.
          </p>
        ) : (
          <ol className="mt-3 space-y-2.5 text-xs">
            {activity.map((entry) => (
              <li key={entry.id} className="flex items-start gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#7ec4f0]" />
                <div className="min-w-0 flex-1">
                  <p className="leading-snug">{entry.summary}</p>
                  <span
                    className={`font-mono text-[10px] ${
                      isDark ? "text-[#8fb6d4]" : "text-[#5b8fb3]"
                    }`}
                  >
                    {formatTimestamp(entry.created_at)}
                  </span>
                </div>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}