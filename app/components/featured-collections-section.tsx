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
  { id: "atelier-core", title: "Atelier Core", subtitle: "Structured staples & heavyweight silhouettes", href: "/collection?collection=atelier-core", badge: "Signature", imageSrc: "/logo.jpeg" },
  { id: "studio-capsules", title: "Studio Capsules", subtitle: "Small-batch seasonal runs & artist collabs", href: "/artist-merch", badge: "Limited", imageSrc: "/hero/campaign.PNG" },
  { id: "bespoke-tailoring", title: "Bespoke Tailoring", subtitle: "Made-to-measure commissions from your brief", href: "/custom-order", badge: "Custom", imageSrc: "/logo.jpeg" },
];

export function FeaturedCollectionsSection({ collections = DEFAULT_COLLECTIONS, title = "Featured Collections", eyebrow = "Curated Edits" }: FeaturedCollectionsSectionProps) {
  if (collections.length === 0) return null;
  return (
    <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-6 flex items-end justify-between">
        <div>
          <p className="sea-eyebrow">{eyebrow}</p>
          <h2 className="mt-1 font-serif text-2xl font-semibold text-[#0b1f33] sm:text-3xl">{title}</h2>
        </div>
        <Link href="/collection" className="text-sm font-medium text-[#176575] underline-offset-4 hover:underline">Explore all</Link>
      </div>
      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {collections.map((item) => (
          <Link key={item.id} href={item.href} className="group relative flex min-h-[260px] flex-col justify-between overflow-hidden rounded-2xl border border-[#0b1f33]/10 bg-[#0b1f33] p-6 text-white transition hover:border-[#7ec8c3]/70">
            {item.imageSrc ? <img src={item.imageSrc} alt={item.title} className="absolute inset-0 h-full w-full object-cover opacity-80 transition duration-300 group-hover:scale-[1.04]" /> : null}
            <div className="absolute inset-0 bg-gradient-to-t from-[#071624]/90 via-[#0b1f33]/40 to-[#0b1f33]/20" />
            <div className="relative z-10 flex justify-end">
              {item.badge ? <span className="rounded-full border border-white/25 bg-[#071624]/55 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.16em] text-[#9fe0da] backdrop-blur-sm">{item.badge}</span> : null}
            </div>
            <div className="relative z-10">
              <h3 className="font-serif text-2xl font-semibold tracking-tight">{item.title}</h3>
              {item.subtitle ? <p className="mt-1.5 text-sm text-[#d7e8ea]">{item.subtitle}</p> : null}
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
