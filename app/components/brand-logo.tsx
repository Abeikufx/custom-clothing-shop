import Link from "next/link";

type BrandLogoProps = {
  src?: string;
  size?: "sm" | "md";
  showWordmark?: boolean;
  className?: string;
};

export function BrandLogo({
  src = "/logo.jpeg",
  size = "md",
  showWordmark = true,
  className = "",
}: BrandLogoProps) {
  const iconSize = size === "sm" ? "h-8 w-8" : "h-10 w-10";
  const textSize = size === "sm" ? "text-lg" : "text-2xl";

  return (
    <Link
      href="/"
      className={`inline-flex shrink-0 items-center gap-2.5 ${className}`}
    >
      <img
        src={src}
        alt="MARS & CO."
        className={`${iconSize} rounded-full object-contain`}
      />
      {showWordmark && (
        <span className={`font-serif tracking-tight ${textSize}`}>
          MARS &amp; <span className="italic">CO.</span>
        </span>
      )}
    </Link>
  );
}