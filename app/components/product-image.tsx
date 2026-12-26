"use client";

import { useState } from "react";

type ProductImageProps = {
  src: string | null | undefined;
  alt: string;
  className?: string;
  fallbackSrc?: string;
};

const DEFAULT_FALLBACK = "/logo.jpeg";

export function ProductImage({
  src,
  alt,
  className = "h-64 w-full object-cover",
  fallbackSrc = DEFAULT_FALLBACK,
}: ProductImageProps) {
  const normalizedSrc = src?.trim() || null;
  const [failedSource, setFailedSource] = useState<string | null>(null);
  const [fallbackFailed, setFallbackFailed] = useState(false);

  const currentSrc =
    normalizedSrc && failedSource !== normalizedSrc
      ? normalizedSrc
      : fallbackFailed
        ? null
        : fallbackSrc;

  function handleError() {
    if (normalizedSrc && failedSource !== normalizedSrc) {
      setFailedSource(normalizedSrc);
      return;
    }
    setFallbackFailed(true);
  }

  if (!currentSrc) {
    return (
      <div
        className={`flex items-center justify-center bg-[#c5e3f5] text-sm text-[#2f5270] ${className}`}
        role="img"
        aria-label={alt}
      >
        Image coming soon
      </div>
    );
  }

  return (
    <img
      src={currentSrc}
      alt={alt}
      onError={handleError}
      className={className}
      loading="lazy"
      decoding="async"
    />
  );
}
