"use client";

import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useEffect, useMemo, useState } from "react";

interface SubscriberRow {
  id?: string;
  email: string;
  source?: string | null;
  subscribed_at?: string | null;
}

export default function AdminNewsletterPage() {
  const [rows, setRows] = useState<SubscriberRow[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [token, setToken] = useState(() =>
    typeof window !== "undefined" ? window.sessionStorage.getItem("mars_admin_token") || "" : ""
  );
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const res = await fetch("/api/newsletter", {
          cache: "no-store",
          headers: { Authorization: `Bearer ${(await supabase.auth.getSession()).data.session?.access_token ?? ""}` },
        });
        const data = await res.json().catch(() => null);
        if (!res.ok) {
          throw new Error(data?.error || "Failed to load subscribers.");
        }
        if (active) {
          setRows(Array.isArray(data?.subscribers) ? data.subscribers : []);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Could not load subscribers.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [reloadKey, token]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (r) =>
        r.email.toLowerCase().includes(q) ||
        (r.source ?? "").toLowerCase().includes(q)
    );
  }, [rows, query]);

  function exportCsv() {
    const header = "email,source,subscribed_at";
    const lines = filtered.map((r) =>
      [r.email, r.source ?? "homepage", r.subscribed_at ?? ""]
        .map((v) => `"${String(v).replaceAll('"', '""')}"`)
        .join(",")
    );
    const blob = new Blob([[header, ...lines].join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "mars-newsletter-subscribers.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  async function copyEmails() {
    const text = filtered.map((r) => r.email).join(", ");
    if (!text) return;
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-neutral-500">
            Admin Console
          </p>
          <h1 className="mt-1 font-serif text-3xl font-semibold text-neutral-950">
            Newsletter Subscribers
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            {rows.length} total saved · {filtered.length} shown
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={copyEmails}
            disabled={filtered.length === 0}
            className="rounded-full border border-neutral-300 bg-white px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-neutral-900 transition hover:border-neutral-950 disabled:opacity-50"
          >
            {copied ? "Copied" : "Copy Emails"}
          </button>
          <button
            type="button"
            onClick={exportCsv}
            disabled={filtered.length === 0}
            className="rounded-full bg-[#191d16] px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#f7f3eb] transition hover:bg-[#2f3729] disabled:opacity-50"
          >
            Export CSV
          </button>
          <Link
            href="/admin"
            className="rounded-full border border-neutral-300 px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-neutral-700 hover:text-neutral-950"
          >
            Back to Admin
          </Link>
        </div>
      </div>

      <div className="mb-5 flex flex-wrap items-center gap-3">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter by email or source..."
          className="w-full max-w-md rounded-full border border-neutral-300 bg-white px-5 py-2.5 text-sm text-neutral-950 outline-none focus:border-neutral-950"
        />
        <input
          type="password"
          value={token}
          onChange={(e) => {
            const next = e.target.value;
            setToken(next);
            if (typeof window !== "undefined") {
              window.sessionStorage.setItem("mars_admin_token", next);
            }
          }}
          placeholder="Admin token (if enabled)"
          className="w-full max-w-xs rounded-full border border-neutral-300 bg-white px-4 py-2.5 text-sm text-neutral-950 outline-none focus:border-neutral-950"
        />
        <button
          type="button"
          onClick={() => setReloadKey((k) => k + 1)}
          className="rounded-full border border-neutral-300 bg-white px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-neutral-900 hover:border-neutral-950"
        >
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="rounded-2xl border border-neutral-200 bg-white p-8 text-sm text-neutral-600">
          Loading subscribers...
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">
          {error}
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
          <table className="min-w-full divide-y divide-neutral-200 text-left text-sm">
            <thead className="bg-[#f5f1e8] text-xs font-semibold uppercase tracking-[0.16em] text-neutral-700">
              <tr>
                <th className="px-5 py-3.5">Email</th>
                <th className="px-5 py-3.5">Source</th>
                <th className="px-5 py-3.5">Subscribed</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-5 py-8 text-center text-neutral-500">
                    No matching subscribers yet.
                  </td>
                </tr>
              ) : (
                filtered.map((row, idx) => (
                  <tr key={row.id ?? `${row.email}-${idx}`} className="hover:bg-neutral-50">
                    <td className="px-5 py-3.5 font-medium text-neutral-950">{row.email}</td>
                    <td className="px-5 py-3.5 text-neutral-600">{row.source ?? "homepage"}</td>
                    <td className="px-5 py-3.5 text-neutral-600">
                      {row.subscribed_at
                        ? new Date(row.subscribed_at).toLocaleString()
                        : "—"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}