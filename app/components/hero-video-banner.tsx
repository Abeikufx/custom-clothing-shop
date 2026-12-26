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
  subtitle = "Coastal tailoring and custom garments crafted in Ghana.",
  ctaLabel = "Shop Collection",
  ctaHref = "/collection",
}: HeroVideoBannerProps) {
  const [videoFailed, setVideoFailed] = useState(false);
  const showVideo = Boolean(videoSrc) && !videoFailed;

  return (
    <section className="relative h-[85vh] min-h-[520px] w-full overflow-hidden bg-[#062033]">
      <img
        src={posterSrc}
        alt={title}
        className="absolute inset-0 h-full w-full object-cover opacity-70"
      />

      {showVideo ? (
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
      ) : (
        <div className="pointer-events-none absolute inset-0 animate-pulse bg-[radial-gradient(circle_at_20%_20%,rgba(26,166,201,0.22),transparent_42%),radial-gradient(circle_at_80%_10%,rgba(126,208,228,0.16),transparent_40%)]" />
      )}

      <div className="absolute inset-0 bg-gradient-to-t from-[#062033] via-[#062033]/45 to-transparent" />
      <div className="sea-wave absolute inset-x-0 bottom-0 h-16 opacity-90" />

      <div className="relative z-10 flex h-full flex-col items-start justify-end px-6 pb-20 sm:px-12 lg:px-20">
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.25em] text-[#7ed0e4]">
          Coastal campaign
        </p>
        <h1 className="max-w-xl font-serif text-4xl font-semibold tracking-tight text-white sm:text-6xl">
          {title}
        </h1>
        <p className="mt-3 max-w-md text-sm text-white/80 sm:text-base">
          {subtitle}
        </p>
        <div className="mt-6 flex items-center gap-3">
          <Link
            href={ctaHref}
            className="rounded-full bg-[#1aa6c9] px-6 py-2.5 text-sm font-medium text-white transition hover:bg-[#1488a8]"
          >
            {ctaLabel}
          </Link>
        </div>
      </div>
    </section>
  );
}
