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
  showWordmark = true,
  className = "",
}: BrandLogoProps) {
  const frameSize =
    size === "sm"
      ? "h-8 w-8 rounded-full sm:h-9 sm:w-9"
      : size === "md"
        ? "h-9 w-9 rounded-full sm:h-11 sm:w-11"
        : "h-9 w-9 rounded-full sm:h-12 sm:w-12";

  const textSize =
    size === "sm"
      ? "text-base"
      : size === "md"
        ? "text-lg sm:text-xl"
        : "text-base sm:text-2xl";

  return (
    <Link
      href="/"
      aria-label="MARS & CO. Home"
      className={`inline-flex shrink-0 items-center gap-2 sm:gap-2.5 ${className}`}
    >
      <img
        src={src}
        alt="MARS & CO."
        className={`${frameSize} border border-[#29251f]/15 bg-white object-cover shadow-sm`}
      />
      {showWordmark && (
        <span className={`font-serif tracking-tight ${textSize}`}>
          MARS &amp; <span className="italic">CO.</span>
        </span>
      )}
    </Link>
  );
}