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
      ? "h-11 w-24 rounded-xl"
      : size === "md"
        ? "h-14 w-28 rounded-2xl"
        : "h-16 w-32 sm:h-20 sm:w-40 rounded-2xl";

  const textSize =
    size === "sm"
      ? "text-lg"
      : size === "md"
        ? "text-xl"
        : "text-2xl sm:text-3xl";

  return (
    <Link
      href="/"
      aria-label="MARS & CO. Home"
      className={`inline-flex shrink-0 items-center gap-3 ${className}`}
    >
      <img
        src={src}
        alt="MARS & CO."
        className={`${frameSize} border border-[#29251f]/15 bg-white object-contain p-1 shadow-sm`}
      />
      {showWordmark && (
        <span className={`font-serif tracking-tight ${textSize}`}>
          MARS &amp; <span className="italic">CO.</span>
        </span>
      )}
    </Link>
  );
}