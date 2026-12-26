"use client";

import { useState, type FormEvent } from "react";

interface NewsletterSignupSectionProps {
  eyebrow?: string;
  heading?: string;
  description?: string;
}

export function NewsletterSignupSection({
  eyebrow = "Private Access",
  heading = "Drops, Restocks & Studio Notes",
  description = "Early links for limited capsules, custom tailoring slots, and seasonal lookbooks.",
}: NewsletterSignupSectionProps) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [message, setMessage] = useState("");
  const [consent, setConsent] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || !trimmed.includes("@")) {
      setStatus("error");
      setMessage("Enter a valid email address.");
      return;
    }
    if (!consent) {
      setStatus("error");
      setMessage("Confirm consent to receive studio emails.");
      return;
    }

    setStatus("submitting");
    setMessage("");

    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmed, consent: true }),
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

    setStatus("error");
    setMessage("Could not sign you up. Please try again.");
  }

  return (
    <section id="newsletter" className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="overflow-hidden rounded-3xl border border-[#072a4a]/10 bg-[#072a4a] p-6 text-white sm:p-10">
        <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#7ec4f0]">
              {eyebrow}
            </p>
            <h2 className="mt-1 font-serif text-2xl font-semibold text-white sm:text-3xl">
              {heading}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#c5e3f5]">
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
                className="w-full flex-1 rounded-full border border-white/20 bg-[#e8f4fc] px-5 py-3 text-sm text-[#06243d] outline-none transition focus:border-[#7ec4f0]"
              />
              <button
                type="submit"
                disabled={status === "submitting"}
                className="rounded-full bg-[#7ec4f0] px-6 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-[#072a4a] transition hover:bg-[#a9d8f6] disabled:opacity-60"
              >
                {status === "submitting" ? "Joining..." : "Join List"}
              </button>
            </div>
            <label className="mt-3 flex items-center gap-2 text-xs text-[#c5e3f5]">
              <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} />
              I agree to receive MARS & CO. emails. I can unsubscribe later.
            </label>
            {message ? (
              <p
                className={`mt-2.5 text-xs font-medium ${
                  status === "error" ? "text-[#ffb4b4]" : "text-[#7ec4f0]"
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