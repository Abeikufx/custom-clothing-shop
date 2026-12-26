import Link from "next/link";
import { DisplayPrice } from "@/app/components/display-price";

export interface ArrivalProduct {
  id: string;
  name: string;
  slug?: string | null;
  price?: number | null;
  currency?: string | null;
  image_url?: string | null;
  created_at?: string | null;
  is_published?: boolean | null;
}

interface NewArrivalsSectionProps {
  products: ArrivalProduct[];
  limit?: number;
  title?: string;
  viewAllHref?: string;
}

export function NewArrivalsSection({
  products,
  limit = 4,
  title = "New Arrivals",
  viewAllHref = "/collection",
}: NewArrivalsSectionProps) {
  const items = products
    .filter((p) => p.is_published !== false)
    .sort((a, b) => {
      const aTime = a.created_at ? new Date(a.created_at).getTime() : 0;
      const bTime = b.created_at ? new Date(b.created_at).getTime() : 0;
      return bTime - aTime;
    })
    .slice(0, limit);

  if (items.length === 0) return null;

  return (
    <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-6 flex items-end justify-between">
        <div>
          <p className="sea-eyebrow">
            Just Dropped
          </p>
          <h2 className="mt-1 font-serif text-2xl font-semibold text-[#072a4a] sm:text-3xl">
            {title}
          </h2>
        </div>
        <Link
          href={viewAllHref}
          className="text-sm font-medium text-[#0d5ea8] underline-offset-4 hover:underline"
        >
          View all
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
        {items.map((product) => {
          const href = `/products/${product.id}`;
          const formattedPrice =
            typeof product.price === "number" ? (
              <DisplayPrice amount={product.price} />
            ) : null;

          return (
            <Link
              key={product.id}
              href={href}
              className="group overflow-hidden rounded-2xl border border-[#072a4a]/8 bg-[#e8f4fc] shadow-[0_12px_28px_-20px_rgba(11,31,51,0.4)] transition duration-300 hover:-translate-y-1 hover:border-[#0d5ea8]/25 hover:shadow-[0_18px_36px_-18px_rgba(23,101,117,0.35)]"
            >
              <div className="aspect-[4/5] w-full overflow-hidden bg-[#c5e3f5]">
                {product.image_url ? (
                  <img
                    src={product.image_url}
                    alt={product.name}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-xs text-neutral-500">
                    Image soon
                  </div>
                )}
              </div>
              <div className="p-3.5">
                <p className="truncate text-sm font-medium text-[#072a4a]">
                  {product.name}
                </p>
                {formattedPrice && (
                  <p className="mt-1 text-xs font-medium text-neutral-700">
                    {formattedPrice}
                  </p>
                )}
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}