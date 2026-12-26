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
    <section className="relative h-[88vh] min-h-[560px] w-full overflow-hidden bg-[#071624]">
      <img
        src={posterSrc}
        alt={title}
        className="absolute inset-0 h-full w-full object-cover opacity-80"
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

      <div className="sea-hero-depth absolute inset-0" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-[#071624]/55 to-transparent" />

      <div className="relative z-10 flex h-full flex-col items-start justify-end px-6 pb-28 sm:px-12 lg:px-20">
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.28em] text-[#9fe0da]">
          Coastal Atelier · Accra
        </p>
        <h1 className="max-w-2xl font-serif text-5xl font-semibold tracking-tight text-white sm:text-7xl">
          {title}
        </h1>
        <p className="mt-4 max-w-lg text-sm leading-relaxed text-[#d7e8ea] sm:text-base">
          {subtitle}
        </p>
        <div className="mt-7 flex flex-wrap items-center gap-3">
          <Link
            href={ctaHref}
            className="rounded-full bg-[#7ec8c3] px-6 py-2.5 text-sm font-semibold text-[#0b1f33] transition hover:bg-[#a8ddd8]"
          >
            {ctaLabel}
          </Link>
          <Link
            href="/custom-order"
            className="rounded-full border border-white/30 bg-white/10 px-6 py-2.5 text-sm font-medium text-white backdrop-blur-md transition hover:bg-white/20"
          >
            Custom studio
          </Link>
        </div>
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20">
        <svg
          className="sea-wave sea-tide text-[#f4f8f9]"
          viewBox="0 0 1440 120"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            fill="currentColor"
            d="M0,64 C180,112 360,16 540,48 C720,80 900,112 1080,72 C1260,32 1350,56 1440,64 L1440,120 L0,120 Z"
          />
        </svg>
      </div>
    </section>
  );
}
