import Link from "next/link";

export interface CollectionItem {
  id: string;
  title: string;
  subtitle?: string;
  href: string;
  imageSrc?: string;
  badge?: string;
}

interface FeaturedCollectionsSectionProps {
  collections?: CollectionItem[];
  title?: string;
  eyebrow?: string;
}

const DEFAULT_COLLECTIONS: CollectionItem[] = [
  {
    id: "atelier-core",
    title: "Atelier Core",
    subtitle: "Structured staples & heavyweight silhouettes",
    href: "/collection?collection=atelier-core",
    badge: "Signature",
  },
  {
    id: "studio-capsules",
    title: "Studio Capsules",
    subtitle: "Small-batch seasonal runs & artist collabs",
    href: "/artist-merch",
    badge: "Limited",
  },
  {
    id: "bespoke-tailoring",
    title: "Bespoke Tailoring",
    subtitle: "Made-to-measure commissions from your brief",
    href: "/custom-order",
    badge: "Custom",
  },
];

export function FeaturedCollectionsSection({
  collections = DEFAULT_COLLECTIONS,
  title = "Featured Collections",
  eyebrow = "Curated Edits",
}: FeaturedCollectionsSectionProps) {
  if (collections.length === 0) return null;

  return (
    <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-6 flex items-end justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-neutral-500">
            {eyebrow}
          </p>
          <h2 className="mt-1 font-serif text-2xl font-semibold text-neutral-950 sm:text-3xl">
            {title}
          </h2>
        </div>
        <Link
          href="/collection"
          className="text-sm font-medium text-neutral-800 underline-offset-4 hover:underline"
        >
          Explore all
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {collections.map((item) => (
          <Link
            key={item.id}
            href={item.href}
            className="group relative flex min-h-[240px] flex-col justify-between overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-950 p-6 text-white transition hover:border-amber-300/60"
          >
            {item.imageSrc ? (
              <img
                src={item.imageSrc}
                alt={item.title}
                className="absolute inset-0 h-full w-full object-cover opacity-55 transition duration-300 group-hover:scale-[1.04]"
              />
            ) : null}
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/20" />
            <div className="relative z-10 flex justify-end">
              {item.badge ? (
                <span className="rounded-full border border-white/25 bg-black/40 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.16em] text-amber-200">
                  {item.badge}
                </span>
              ) : null}
            </div>
            <div className="relative z-10">
              <h3 className="font-serif text-2xl font-semibold tracking-tight">
                {item.title}
              </h3>
              {item.subtitle ? (
                <p className="mt-1.5 text-sm text-neutral-200">
                  {item.subtitle}
                </p>
              ) : null}
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
