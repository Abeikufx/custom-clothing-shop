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
  const iconSize =
    size === "sm"
      ? "h-10 w-10"
      : size === "md"
        ? "h-12 w-12"
        : "h-14 w-14 sm:h-16 sm:w-16";

  const textSize =
    size === "sm"
      ? "text-lg"
      : size === "md"
        ? "text-xl"
        : "text-2xl sm:text-3xl";

  return (
    <Link
      href="/"
      className={`inline-flex shrink-0 items-center gap-3 ${className}`}
    >
      <img
        src={src}
        alt="MARS & CO."
        className={`${iconSize} rounded-full border border-[#29251f]/15 bg-white object-cover shadow-sm`}
      />
      {showWordmark && (
        <span className={`font-serif tracking-tight ${textSize}`}>
          MARS &amp; <span className="italic">CO.</span>
        </span>
      )}
    </Link>
  );
}