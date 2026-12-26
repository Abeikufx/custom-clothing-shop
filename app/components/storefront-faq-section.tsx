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
      "Ready-to-wear pieces dispatch within 1–3 business days. Accra delivery is 1–2 business days, Central Region (Cape Coast, Kasoa, Winneba, Mankessim) is Free Delivery — GHS 0, and other Ghana regions take 3–7 business days. Bespoke commissions and artist capsules typically take 7–14 business days depending on fabric sourcing and embroidery.",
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
      <div className="rounded-3xl border border-[#7ec4f0]/25 bg-[#072a4a] p-6 text-white shadow-[0_12px_28px_-18px_rgba(7,42,74,0.45)] sm:p-10">
        <div className="mb-8 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#7ec4f0]">
            {eyebrow}
          </p>
          <h2 className="mt-1 font-serif text-2xl font-semibold text-white sm:text-3xl">
            {heading}
          </h2>
        </div>

        <div className="divide-y divide-white/15 border-y border-white/15">
          {items.map((item) => {
            const isOpen = openId === item.id;
            return (
              <div key={item.id} className="py-4">
                <button
                  type="button"
                  onClick={() => setOpenId(isOpen ? null : item.id)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-4 text-left"
                >
                  <span className="font-serif text-lg font-semibold text-white">
                    {item.question}
                  </span>
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#7ec4f0]/50 text-sm font-semibold text-[#7ec4f0]">
                    {isOpen ? "−" : "+"}
                  </span>
                </button>
                {isOpen ? (
                  <p className="mt-3 pr-10 text-sm leading-relaxed text-[#d6ebf8]">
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