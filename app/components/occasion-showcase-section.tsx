import Link from "next/link";
import { OCCASIONS } from "@/lib/catalog";

const COPY: Record<(typeof OCCASIONS)[number], string> = {
  Casual: "Everyday coastal ease",
  Parties: "Evening and celebration fits",
  Work: "Sharp studio tailoring",
  "Special Events": "Weddings, ceremonies, and milestones",
};

export function OccasionShowcaseSection() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#4d6a78]">
        Dress the moment
      </p>
      <h2 className="mt-1 font-serif text-2xl font-semibold text-[#062033] sm:text-3xl">
        Shop by occasion
      </h2>
      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {OCCASIONS.map((occasion) => (
          <Link
            key={occasion}
            href={`/collection?occasion=${encodeURIComponent(occasion)}`}
            className="rounded-2xl bg-[#062033] p-5 text-white transition hover:-translate-y-0.5 hover:bg-[#0a3a52]"
          >
            <p className="font-serif text-xl">{occasion}</p>
            <p className="mt-2 text-xs text-white/70">{COPY[occasion]}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}
