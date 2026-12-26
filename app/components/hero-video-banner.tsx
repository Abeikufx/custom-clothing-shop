"use client";

import Link from "next/link";
import { useState } from "react";

interface HeroVideoBannerProps {
  videoSrc?: string;
  posterSrc: string;
  title?: string;
  subtitle?: string;
  ctaLabel?: string;
  ctaHref?: string;
}

export function HeroVideoBanner({
  videoSrc,
  posterSrc,
  title = "MARS & CO.",
  subtitle = "Elevated streetwear & custom garments crafted in Ghana.",
  ctaLabel = "Shop Collection",
  ctaHref = "/collection",
}: HeroVideoBannerProps) {
  const [videoFailed, setVideoFailed] = useState(false);
  const showVideo = Boolean(videoSrc) && !videoFailed;

  return (
    <section className="relative h-[85vh] min-h-[520px] w-full overflow-hidden bg-black">
      <img
        src={posterSrc}
        alt={title}
        className="absolute inset-0 h-full w-full object-cover opacity-75"
      />

      {showVideo && (
        <video
          autoPlay
          loop
          muted
          playsInline
          poster={posterSrc}
          onError={() => setVideoFailed(true)}
          className="absolute inset-0 h-full w-full object-cover opacity-70"
        >
          <source src={videoSrc} type="video/mp4" />
        </video>
      )}

      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />

      <div className="relative z-10 flex h-full flex-col items-start justify-end px-6 pb-16 sm:px-12 lg:px-20">
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.25em] text-amber-300/90">
          New Campaign
        </p>
        <h1 className="max-w-xl font-serif text-4xl font-semibold tracking-tight text-white sm:text-6xl">
          {title}
        </h1>
        <p className="mt-3 max-w-md text-sm text-neutral-300 sm:text-base">
          {subtitle}
        </p>
        <div className="mt-6 flex items-center gap-3">
          <Link
            href={ctaHref}
            className="rounded-full bg-amber-300 px-6 py-2.5 text-sm font-medium text-black transition hover:bg-amber-200"
          >
            {ctaLabel}
          </Link>
        </div>
      </div>
    </section>
  );
}