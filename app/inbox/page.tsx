"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Message = { id: string; title: string; link: string; read_at: string | null; created_at: string };

export default function InboxPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [status, setStatus] = useState("Loading...");

  useEffect(() => {
    async function load() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return setStatus("Sign in to see your inbox.");
      const { data, error } = await supabase
        .from("inbox_messages")
        .select("id, title, link, read_at, created_at")
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) return setStatus(error.message);
      setMessages(data as Message[]);
      setStatus(data.length ? "" : "No messages yet.");
      await supabase.from("inbox_messages").update({ read_at: new Date().toISOString() }).is("read_at", null);
    }
    void load();
  }, []);

  return (
    <main className="min-h-screen bg-[#f7f3eb] px-5 py-8 text-[#29251f]">
      <div className="mx-auto max-w-2xl">
        <Link href="/" className="text-sm underline">&larr; Home</Link>
        <h1 className="mt-4 font-serif text-4xl">Inbox</h1>
        {status && <p className="mt-4 text-sm">{status}</p>}
        <ul className="mt-6 space-y-3">
          {messages.map((m) => (
            <li key={m.id}>
              <Link href={m.link} className={"block rounded-2xl p-4 shadow-sm " + (m.read_at ? "bg-white" : "bg-[#fde8c8]")}>
                <span className="block text-sm font-medium">{m.title}</span>
                <span className="text-xs text-stone-500">{new Date(m.created_at).toLocaleString()}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
