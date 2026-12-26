import type { Metadata } from "next";
import { Suspense } from "react";
import { createClient } from "@supabase/supabase-js";
import { pageMetadata, SITE_URL } from "@/lib/seo";
import { isUuid } from "@/lib/ids";

type Props = { params: Promise<{ id: string }>; children: React.ReactNode };

async function loadProduct(id: string) {
  "use cache";
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key || !isUuid(id)) return null;
  const supabase = createClient(url, key);
  const { data } = await supabase
    .from("products")
    .select("id, name, description, price, image_url, is_active")
    .eq("id", id)
    .maybeSingle();
  if (!data) return null;
  const { data: reviews } = await supabase
    .from("product_reviews")
    .select("rating")
    .eq("product_id", id);
  const ratings = (reviews ?? []).map((review) => Number(review.rating)).filter((rating) => rating > 0);
  return {
    ...data,
    ratingCount: ratings.length,
    ratingValue: ratings.length
      ? ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length
      : 0,
  };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const product = await loadProduct(id);
  if (!product) return pageMetadata("Product | MARS & CO.", "Shop MARS & CO. pieces made in Ghana.", `/products/${id}`);
  return pageMetadata(
    `${product.name} | MARS & CO.`,
    product.description?.trim() || `${product.name} from MARS & CO., made in Ghana.`,
    `/products/${id}`
  );
}

async function ProductJsonLd({ id }: { id: string }) {
  const product = await loadProduct(id);
  if (!product) return null;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    image: product.image_url,
    brand: { "@type": "Brand", name: "MARS & CO." },
    offers: {
      "@type": "Offer",
      priceCurrency: "GHS",
      price: Number(product.price).toFixed(2),
      availability: product.is_active
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      url: `${SITE_URL}/products/${product.id}`,
    },
    ...(product.ratingCount
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: product.ratingValue.toFixed(1),
            reviewCount: product.ratingCount,
          },
        }
      : {}),
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  );
}

async function ProductJsonLdFromParams({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ProductJsonLd id={id} />;
}

export default function ProductLayout({ params, children }: Props) {
  return (
    <>
      <Suspense fallback={null}>
        <ProductJsonLdFromParams params={params} />
      </Suspense>
      {children}
    </>
  );
}
