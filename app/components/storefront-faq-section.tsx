"use client";

import { useState } from "react";

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

interface StorefrontFaqSectionProps {
  items?: FaqItem[];
  eyebrow?: string;
  heading?: string;
}

const DEFAULT_FAQS: FaqItem[] = [
  {
    id: "turnaround",
    question: "How long do ready-to-wear and custom orders take?",
    answer:
      "Ready-to-wear pieces dispatch within 1–3 business days. Bespoke commissions and artist capsules typically take 7–14 business days depending on fabric sourcing and embroidery.",
  },
  {
    id: "sizing",
    question: "Can I submit custom measurements or fit notes?",
    answer:
      "Yes. On custom order briefs you can specify chest, waist, length, and drape preferences so the atelier cuts to your proportions.",
  },
  {
    id: "payments",
    question: "How are payments and order updates handled?",
    answer:
      "Checkout runs through Paystack with instant verification. You can track production stages and receipts inside your dashboard.",
  },
  {
    id: "capsules",
    question: "Do you handle artist merch and team/squad runs?",
    answer:
      "Yes. We produce small-batch runs for recording artists, creatives, and athletes with controlled sizing breakdowns and mockups before production.",
  },
];

export function StorefrontFaqSection({
  items = DEFAULT_FAQS,
  eyebrow = "Client Notes",
  heading = "Frequently Asked Questions",
}: StorefrontFaqSectionProps) {
  const [openId, setOpenId] = useState<string | null>(items[0]?.id ?? null);

  if (items.length === 0) return null;

  return (
    <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-3xl border border-neutral-200 bg-white p-6 sm:p-10">
        <div className="mb-8 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-neutral-500">
            {eyebrow}
          </p>
          <h2 className="mt-1 font-serif text-2xl font-semibold text-neutral-950 sm:text-3xl">
            {heading}
          </h2>
        </div>

        <div className="divide-y divide-neutral-200 border-y border-neutral-200">
          {items.map((item) => {
            const isOpen = openId === item.id;
            return (
              <div key={item.id} className="py-4">
                <button
                  type="button"
                  onClick={() => setOpenId(isOpen ? null : item.id)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-4 rounded-xl px-1 py-1 text-left transition hover:bg-[#f7f3eb]"
                >
                  <span className="font-serif text-lg font-semibold text-neutral-950">
                    {item.question}
                  </span>
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-neutral-300 text-sm font-semibold text-neutral-800">
                    {isOpen ? "−" : "+"}
                  </span>
                </button>
                {isOpen ? (
                  <p className="mt-3 pr-10 text-sm leading-relaxed text-neutral-600">
                    {item.answer}
                  </p>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}