"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { isMissingRelationError } from "@/lib/schema-fallback";
import { PageSkeleton } from "@/app/components/skeleton";

type Entry = {
  id: string;
  actor_email: string | null;
  action: string;
  target_type: string;
  target_id: string | null;
  created_at: string;
};

export default function AdminAuditPage() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    void supabase
      .from("admin_audit_log")
      .select("id, actor_email, action, target_type, target_id, created_at")
      .order("created_at", { ascending: false })
      .limit(100)
      .then(({ data, error }) => {
        if (error) {
          setMessage(isMissingRelationError(error) ? "Apply the Wave 2 migration to view the audit log." : error.message);
        } else {
          setEntries((data ?? []) as Entry[]);
        }
        setLoading(false);
      });
  }, []);

  if (loading) return <PageSkeleton label="Loading audit log" />;

  return (
    <main className="sea-page min-h-screen px-4 py-8 text-[#06243d]">
      <div className="mx-auto max-w-5xl">
        <h1 className="font-serif text-4xl">Audit log</h1>
        {message && <p className="mt-3 text-sm">{message}</p>}
        <ul className="mt-6 space-y-3">
          {entries.map((entry) => (
            <li key={entry.id} className="rounded-2xl bg-[#e8f4fc] p-4 text-sm">
              <p className="font-medium">{entry.action}</p>
              <p className="text-xs text-[#2f5270]">
                {entry.actor_email || "staff"} · {entry.target_type} {entry.target_id || ""} · {new Date(entry.created_at).toLocaleString()}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
