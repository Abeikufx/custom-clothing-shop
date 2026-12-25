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
      ? "h-12 w-24 rounded-xl"
      : size === "md"
        ? "h-14 w-28 rounded-2xl"
        : "h-14 w-28 sm:h-20 sm:w-44 rounded-2xl";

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
        className={`${frameSize} bg-[#f7f3eb] object-cover`}
      />
      {showWordmark && (
        <span className={`font-serif tracking-tight ${textSize}`}>
          MARS &amp; <span className="italic">CO.</span>
        </span>
      )}
    </Link>
  );
}