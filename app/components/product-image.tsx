"use client";

import { useEffect, useState } from "react";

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
  const [currentSrc, setCurrentSrc] = useState<string | null>(src?.trim() || null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setCurrentSrc(src?.trim() || null);
    setFailed(false);
  }, [src]);

  function handleError() {
    if (!failed && fallbackSrc && currentSrc !== fallbackSrc) {
      setCurrentSrc(fallbackSrc);
      setFailed(true);
      return;
    }
    setCurrentSrc(null);
    setFailed(true);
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