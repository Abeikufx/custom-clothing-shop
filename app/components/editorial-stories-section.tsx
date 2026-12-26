import Link from "next/link";

export interface EditorialStory {
  id: string;
  tag: string;
  title: string;
  excerpt: string;
  href: string;
  readTime?: string;
  imageSrc?: string;
}

interface EditorialStoriesSectionProps {
  stories?: EditorialStory[];
  title?: string;
  eyebrow?: string;
}

const DEFAULT_STORIES: EditorialStory[] = [
  {
    id: "accra-atelier-notes",
    tag: "Craft",
    title: "Inside the Fit: Heavyweight Drape Without the Bulk",
    excerpt: "How we balance structured shoulders, custom dye lots, and breathable weaves for daily wear.",
    href: "/custom-order",
    readTime: "3 min read",
  },
  {
    id: "artist-capsule-process",
    tag: "Collaborations",
    title: "From Studio Session to Small-Batch Merch",
    excerpt: "Building limited garments alongside recording artists without sacrificing seam or print longevity.",
    href: "/artist-merch",
    readTime: "4 min read",
  },
  {
    id: "matchday-tailoring",
    tag: "Performance",
    title: "Tunnel Fits & Post-Match Recovery Silhouettes",
    excerpt: "Relaxed proportions and durable trims engineered for travel, press rooms, and off-pitch life.",
    href: "/footballers",
    readTime: "3 min read",
  },
];

export function EditorialStoriesSection({
  stories = DEFAULT_STORIES,
  title = "Editorial & Journal",
  eyebrow = "Notes From Mars & Co.",
}: EditorialStoriesSectionProps) {
  if (stories.length === 0) return null;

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
          Shop the look
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {stories.map((story) => (
          <Link
            key={story.id}
            href={story.href}
            className="group flex flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white transition hover:border-neutral-400"
          >
            <div className="relative aspect-[16/10] w-full overflow-hidden bg-neutral-950">
              {story.imageSrc ? (
                <img
                  src={story.imageSrc}
                  alt={story.title}
                  className="h-full w-full object-cover opacity-85 transition duration-300 group-hover:scale-[1.03]"
                />
              ) : (
                <div className="flex h-full w-full items-end bg-gradient-to-br from-neutral-900 via-neutral-800 to-neutral-950 p-5">
                  <span className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-300/90">
                    {story.tag}
                  </span>
                </div>
              )}
            </div>

            <div className="flex flex-1 flex-col justify-between p-5">
              <div>
                <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-neutral-500">
                  <span>{story.tag}</span>
                  {story.readTime ? (
                    <>
                      <span>·</span>
                      <span>{story.readTime}</span>
                    </>
                  ) : null}
                </div>
                <h3 className="mt-2 font-serif text-xl font-semibold leading-snug text-neutral-950 group-hover:underline">
                  {story.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-neutral-600">
                  {story.excerpt}
                </p>
              </div>
              <span className="mt-4 inline-flex text-xs font-semibold uppercase tracking-[0.16em] text-neutral-900">
                Read more →
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
