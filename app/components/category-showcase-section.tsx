import Link from "next/link";

export interface CategoryTile {
  title: string;
  subtitle?: string;
  href: string;
  imageSrc?: string;
}

interface CategoryShowcaseSectionProps {
  categories?: CategoryTile[];
  title?: string;
  eyebrow?: string;
}

const DEFAULT_CATEGORIES: CategoryTile[] = [
  { title: "All Collection", subtitle: "Ready-to-wear essentials", href: "/collection", imageSrc: "/logo.jpeg" },
  { title: "Custom Orders", subtitle: "Your idea, tailored", href: "/custom-order", imageSrc: "/hero/campaign.PNG" },
  { title: "Artist Merch", subtitle: "Limited capsule drops", href: "/artist-merch", imageSrc: "/logo.jpeg" },
  { title: "Footballers", subtitle: "Matchday & tunnel fits", href: "/footballers", imageSrc: "/logo.jpeg" },
];

export function CategoryShowcaseSection({ categories = DEFAULT_CATEGORIES, title = "Shop by Category", eyebrow = "Explore" }: CategoryShowcaseSectionProps) {
  if (categories.length === 0) return null;
  return (
    <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-neutral-500">{eyebrow}</p>
        <h2 className="mt-1 font-serif text-2xl font-semibold text-neutral-950 sm:text-3xl">{title}</h2>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {categories.map((category) => (
          <Link key={category.href} href={category.href} className="group relative flex min-h-[190px] flex-col justify-end overflow-hidden rounded-2xl border border-neutral-200 bg-[#141712] p-5 text-white shadow-sm transition hover:-translate-y-0.5 hover:border-amber-300/60 hover:shadow-lg">
            {category.imageSrc ? <img src={category.imageSrc} alt={category.title} className="absolute inset-0 h-full w-full object-cover opacity-80 transition duration-300 group-hover:scale-[1.04]" /> : null}
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />
            <div className="relative z-10">
              <p className="font-serif text-xl font-semibold tracking-tight">{category.title}</p>
              {category.subtitle ? <p className="mt-1 text-xs text-neutral-300">{category.subtitle}</p> : null}
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
