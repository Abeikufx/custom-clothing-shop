"use client";

import { useState, type FormEvent } from "react";

interface NewsletterSignupSectionProps {
  eyebrow?: string;
  heading?: string;
  description?: string;
}

export function NewsletterSignupSection({
  eyebrow = "Private Access",
  heading = "Drops, Restocks & Atelier Notes",
  description = "Early links for limited capsules, custom tailoring slots, and seasonal lookbooks.",
}: NewsletterSignupSectionProps) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [message, setMessage] = useState("");

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || !trimmed.includes("@")) {
      setStatus("error");
      setMessage("Enter a valid email address.");
      return;
    }

    setStatus("submitting");
    setMessage("");

    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmed }),
      });

      if (res.ok) {
        setStatus("success");
        setMessage("You're on the list for early drops.");
        setEmail("");
        return;
      }
    } catch {
      // Fallback below if /api/newsletter is not wired yet
    }

    try {
      window.localStorage.setItem("mars_newsletter_email", trimmed);
      setStatus("success");
      setMessage("Saved to your local list. We'll connect backend sync next.");
      setEmail("");
    } catch {
      setStatus("error");
      setMessage("Could not save right now. Try again.");
    }
  }

  return (
    <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-3xl border border-neutral-200 bg-[#f5f1e8] p-6 sm:p-10">
        <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-neutral-600">
              {eyebrow}
            </p>
            <h2 className="mt-1 font-serif text-2xl font-semibold text-neutral-950 sm:text-3xl">
              {heading}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-neutral-700">
              {description}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="lg:col-span-6">
            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@domain.com"
                aria-label="Email address"
                required
                className="w-full flex-1 rounded-full border border-neutral-300 bg-white px-5 py-3 text-sm text-neutral-950 outline-none transition focus:border-neutral-950"
              />
              <button
                type="submit"
                disabled={status === "submitting"}
                className="rounded-full bg-[#191d16] px-6 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-[#f7f3eb] transition hover:bg-[#2f3729] disabled:opacity-60"
              >
                {status === "submitting" ? "Joining..." : "Join List"}
              </button>
            </div>
            {message ? (
              <p
                className={`mt-2.5 text-xs font-medium ${
                  status === "error" ? "text-red-700" : "text-emerald-800"
                }`}
              >
                {message}
              </p>
            ) : null}
          </form>
        </div>
      </div>
    </section>
  );
}