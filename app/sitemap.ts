import type { MetadataRoute } from "next";
import { createClient } from "@supabase/supabase-js";
import { SITE_URL } from "@/lib/seo";

const STATIC_PATHS = [
  "/",
  "/collection",
  "/artist-merch",
  "/artists",
  "/lookbook",
  "/footballers",
  "/custom-order",
  "/custom-studio",
  "/bulk-orders",
  "/bundles",
  "/drops",
  "/gift-cards",
  "/community",
  "/style-assistant",
  "/rewards",
  "/merch-box",
  "/ambassadors",
  "/creator",
  "/offline",
  "/faq",
  "/delivery-returns",
  "/quality-promise",
  "/returns",
  "/campaigns/coastal-capsule",
  "/campaigns/harbour-flash",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  "use cache";
  const entries: MetadataRoute.Sitemap = STATIC_PATHS.map((path) => ({
    url: `${SITE_URL}${path}`,
    changeFrequency: "weekly",
    priority: path === "/" ? 1 : 0.7,
  }));

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return entries;

  try {
    const supabase = createClient(url, key);
    const { data } = await supabase.from("products").select("id, created_at").eq("is_active", true);
    for (const product of data ?? []) {
      entries.push({
        url: `${SITE_URL}/products/${product.id}`,
        lastModified: product.created_at,
        changeFrequency: "weekly",
        priority: 0.8,
      });
    }
  } catch {
    return entries;
  }

  return entries;
}
