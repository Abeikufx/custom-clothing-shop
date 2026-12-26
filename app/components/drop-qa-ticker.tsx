"use client";

import { FormEvent, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Qa = { id: string; author_name: string; question: string; answer: string | null };

export function DropQaTicker() {
  const [rows, setRows] = useState<Qa[]>([]);
  const [question, setQuestion] = useState("");
  const [message, setMessage] = useState("");

  async function load() {
    const { data } = await supabase
      .from("drop_qa_messages")
      .select("id, author_name, question, answer")
      .eq("published", true)
      .order("created_at", { ascending: false })
      .limit(12);
    setRows((data ?? []) as Qa[]);
  }

  useEffect(() => {
    let active = true;
    async function loadRows() {
      const { data } = await supabase
        .from("drop_qa_messages")
        .select("id, author_name, question, answer")
        .eq("published", true)
        .order("created_at", { ascending: false })
        .limit(12);
      if (!active) return;
      if (data?.length) setRows(data as Qa[]);
      else {
        try {
          setRows(JSON.parse(window.localStorage.getItem("mars-drop-qa") || "[]") as Qa[]);
        } catch {
          setRows([]);
        }
      }
    }
    void loadRows();
    const channel = supabase
      .channel("drop-qa")
      .on("postgres_changes", { event: "*", schema: "public", table: "drop_qa_messages" }, () => {
        void loadRows();
      })
      .subscribe();
    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, []);

  async function ask(event: FormEvent) {
    event.preventDefault();
    const { error } = await supabase.from("drop_qa_messages").insert({
      author_name: "Shopper",
      question: question.trim(),
    });
    if (error) {
      const local = JSON.parse(window.localStorage.getItem("mars-drop-qa") || "[]") as Qa[];
      local.unshift({ id: crypto.randomUUID(), author_name: "Shopper", question: question.trim(), answer: null });
      window.localStorage.setItem("mars-drop-qa", JSON.stringify(local.slice(0, 12)));
      setRows(local);
      setMessage("Question saved on this device until the studio Q&A table is available.");
    } else {
      setMessage("Question sent to the studio.");
      await load();
    }
    setQuestion("");
  }

  return (
    <section className="mt-10 rounded-3xl bg-white p-5">
      <h2 className="font-serif text-2xl">Live drop Q&A</h2>
      <form onSubmit={(event) => void ask(event)} className="mt-3 flex gap-2">
        <input
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          minLength={4}
          required
          aria-label="Ask about an upcoming Ghana drop"
          placeholder="Ask about an upcoming Ghana drop"
          className="min-w-0 flex-1 rounded-full border px-4 py-2 text-sm"
        />
        <button type="submit" className="rounded-full bg-[#0d5ea8] px-4 py-2 text-sm text-white">
          Ask
        </button>
      </form>
      {message && <p className="mt-2 text-sm">{message}</p>}
      <ul className="mt-4 space-y-3 text-sm">
        {rows.map((row) => (
          <li key={row.id} className="rounded-2xl bg-[#e8f4fc] p-3">
            <p className="font-medium">{row.question}</p>
            <p className="mt-1 text-[#2f5270]">{row.answer || "Waiting for a studio answer."}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
