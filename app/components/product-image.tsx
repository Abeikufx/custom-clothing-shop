"use client";

import { useState } from "react";

type ProductImageProps = {
  src: string | null | undefined;
  alt: string;
  className?: string;
  fallbackSrc?: string;
};

export function ProductImage({
  src,
  alt,
  className = "h-64 w-full object-cover",
  fallbackSrc = "/IMG_9221.PNG",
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
      <div className="flex h-64 w-full items-center justify-center bg-[#e8dfd1] text-sm text-stone-500">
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
    />
  );
}