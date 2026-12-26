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
    <section className="relative h-[88vh] min-h-[560px] w-full overflow-hidden bg-[#041526]">
      <img
        src={posterSrc}
        alt={title}
        className="absolute inset-0 h-full w-full object-cover opacity-90"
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

      <div className="absolute inset-0 bg-[#1a73c7]/40 mix-blend-screen" />
      <div className="sea-hero-depth absolute inset-0" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-[#072a4a]/55 to-transparent" />

      <div className="relative z-10 flex h-full flex-col items-start justify-end px-6 pb-28 sm:px-12 lg:px-20">
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.28em] text-[#7ec4f0]">
          Coastal Atelier · Accra
        </p>
        <h1 className="max-w-2xl font-serif text-5xl font-semibold tracking-tight text-white sm:text-7xl">
          {title}
        </h1>
        <p className="mt-4 max-w-lg text-sm leading-relaxed text-[#d6ebf8] sm:text-base">
          {subtitle}
        </p>
        <div className="mt-7 flex flex-wrap items-center gap-3">
          <Link
            href={ctaHref}
            className="rounded-full bg-[#1a73c7] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#4aa3e0]"
          >
            {ctaLabel}
          </Link>
          <Link
            href="/custom-order"
            className="rounded-full border border-[#7ec4f0]/50 bg-[#072a4a]/50 px-6 py-2.5 text-sm font-medium text-white backdrop-blur-md transition hover:bg-[#0d5ea8]/70"
          >
            Custom studio
          </Link>
        </div>
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20">
        <svg
          className="sea-wave sea-tide text-[#d7eefb]"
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
