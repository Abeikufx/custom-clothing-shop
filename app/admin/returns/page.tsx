"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { isMissingRelationError } from "@/lib/schema-fallback";

type RequestRow = {
  id: string;
  request_type: string;
  status: string;
  reason: string;
  created_at: string;
};

const STATUSES = ["submitted", "in_review", "approved", "declined", "completed"];

export default function AdminReturnsPage() {
  const [rows, setRows] = useState<RequestRow[]>([]);
  const [message, setMessage] = useState("");

  async function load() {
    const { data, error } = await supabase
      .from("aftercare_requests")
      .select("id, request_type, status, reason, created_at")
      .order("created_at", { ascending: false });
    if (error) {
      setMessage(isMissingRelationError(error) ? "Returns queue appears after the Stage 1 migration." : error.message);
      return;
    }
    setRows((data ?? []) as RequestRow[]);
  }

  useEffect(() => {
    let active = true;
    async function loadRequests() {
      const { data, error } = await supabase
        .from("aftercare_requests")
        .select("id, request_type, status, reason, created_at")
        .order("created_at", { ascending: false });
      if (!active) return;
      if (error) {
        setMessage(isMissingRelationError(error) ? "Returns queue appears after the Stage 1 migration." : error.message);
        return;
      }
      setRows((data ?? []) as RequestRow[]);
    }
    void loadRequests();
    return () => {
      active = false;
    };
  }, []);

  async function update(id: string, status: string) {
    const { error } = await supabase.from("aftercare_requests").update({ status }).eq("id", id);
    setMessage(error ? "Could not update that request." : "Request updated.");
    await load();
  }

  return (
    <main className="sea-page min-h-screen px-4 py-8 text-[#06243d]">
      <div className="mx-auto max-w-4xl">
        <h1 className="font-serif text-4xl">Returns & exchanges</h1>
        {message && <p className="mt-3 text-sm">{message}</p>}
        <ul className="mt-6 space-y-3">
          {rows.map((row) => (
            <li key={row.id} className="rounded-2xl bg-[#e8f4fc] p-4 text-sm">
              <p className="font-medium capitalize">{row.request_type}</p>
              <p className="mt-1">{row.reason}</p>
              <select value={row.status} onChange={(event) => void update(row.id, event.target.value)} className="mt-3 rounded-xl border px-3 py-2">
                {STATUSES.map((status) => <option key={status}>{status}</option>)}
              </select>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
