import Link from "next/link";

type BrandLogoProps = {
  src?: string;
  size?: "sm" | "md" | "lg";
  showWordmark?: boolean;
  className?: string;
};

export function BrandLogo({
  src = "/logo.jpeg",
  size = "lg",
  showWordmark = false,
  className = "",
}: BrandLogoProps) {
  const frameSize =
    size === "sm"
      ? "h-9 w-20 sm:h-10 sm:w-24"
      : size === "md"
        ? "h-10 w-24 sm:h-12 sm:w-28"
        : "h-11 w-24 sm:h-16 sm:w-36";

  const textSize =
    size === "sm"
      ? "text-base"
      : size === "md"
        ? "text-lg sm:text-xl"
        : "text-xl sm:text-3xl";

  return (
    <Link
      href="/"
      aria-label="MARS & CO. Home"
      className={`inline-flex shrink-0 items-center gap-2.5 ${className}`}
    >
      <img
        src={src}
        alt="MARS & CO."
        className={`${frameSize} rounded-lg object-contain mix-blend-multiply`}
      />
      {showWordmark && (
        <span className={`font-serif tracking-tight ${textSize}`}>
          MARS &amp; <span className="italic">CO.</span>
        </span>
      )}
    </Link>
  );
}