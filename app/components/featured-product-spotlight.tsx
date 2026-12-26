"use client";

import Link from "next/link";

interface FeaturedProductSpotlightProps {
  title?: string;
  subtitle?: string;
  description?: string;
  imageSrc: string;
  priceLabel?: string;
  href: string;
  ctaLabel?: string;
}

export function FeaturedProductSpotlight({
  title = "Adwoa Atelier",
  subtitle = "Featured Spotlight",
  description = "Signature tailoring and limited studio pieces crafted with small-batch finishes.",
  imageSrc,
  priceLabel,
  href,
  ctaLabel = "Explore Adwoa Atelier",
}: FeaturedProductSpotlightProps) {
  return (
    <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid items-center gap-8 rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm md:grid-cols-2 md:p-10">
        <div className="overflow-hidden rounded-xl bg-neutral-100">
          <img
            src={imageSrc}
            alt={title}
            className="aspect-[4/5] h-full w-full object-cover"
          />
        </div>

        <div className="space-y-4">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-amber-700">
            {subtitle}
          </p>
          <h2 className="font-serif text-3xl font-semibold tracking-tight text-neutral-950 sm:text-4xl">
            {title}
          </h2>
          {priceLabel && (
            <p className="text-sm font-medium text-neutral-700">{priceLabel}</p>
          )}
          <p className="text-sm leading-relaxed text-neutral-600 sm:text-base">
            {description}
          </p>
          <div className="pt-2">
            <Link
              href={href}
              className="inline-flex items-center rounded-full bg-neutral-950 px-6 py-2.5 text-sm font-medium text-white transition hover:bg-neutral-800"
            >
              {ctaLabel}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}