"use client";

import Link from "next/link";
import type { ReactNode } from "react";

interface FeaturedProductSpotlightProps {
  title?: string;
  subtitle?: string;
  description?: string;
  imageSrc: string;
  priceLabel?: ReactNode;
  href: string;
  ctaLabel?: string;
}

export function FeaturedProductSpotlight({
  title = "MARS & CO.",
  subtitle = "Featured Spotlight",
  description = "Signature tailoring and limited studio pieces crafted with small-batch finishes.",
  imageSrc,
  priceLabel,
  href,
  ctaLabel = "Explore MARS & CO.",
}: FeaturedProductSpotlightProps) {
  return (
    <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid items-center gap-8 rounded-2xl border border-[#0d6e8a]/15 bg-white p-6 shadow-sm md:grid-cols-2 md:p-10">
        <div className="overflow-hidden rounded-xl bg-[#d7eef4]">
          <img
            src={imageSrc}
            alt={title}
            className="aspect-[4/5] h-full w-full object-cover"
          />
        </div>

        <div className="space-y-4">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#0d6e8a]">
            {subtitle}
          </p>
          <h2 className="font-serif text-3xl font-semibold tracking-tight text-[#062033] sm:text-4xl">
            {title}
          </h2>
          {priceLabel && (
            <p className="text-sm font-medium text-[#0c2430]">{priceLabel}</p>
          )}
          <p className="text-sm leading-relaxed text-[#4d6a78] sm:text-base">
            {description}
          </p>
          <div className="pt-2">
            <Link
              href={href}
              className="inline-flex items-center rounded-full bg-[#0d6e8a] px-6 py-2.5 text-sm font-medium text-white transition hover:bg-[#0a3a52]"
            >
              {ctaLabel}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}