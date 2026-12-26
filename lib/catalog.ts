import { supabase } from "@/lib/supabase";
import {
  isMissingColumnError,
  isMissingRelationError,
} from "@/lib/schema-fallback";

export const OCCASIONS = [
  "Casual",
  "Parties",
  "Work",
  "Special Events",
] as const;

export type Occasion = (typeof OCCASIONS)[number];

export type CatalogProduct = {
  id: string;
  name: string;
  category: string | null;
  price: number;
  image_url: string | null;
  image_urls?: string[] | null;
  description?: string | null;
  created_at?: string | null;
  delivery_fee?: number | null;
  occasion?: string | null;
  colour?: string | null;
  fabric?: string | null;
  material?: string | null;
  care_instructions?: string | null;
  specs?: string | null;
  model_height?: string | null;
  model_size?: string | null;
  video_url?: string | null;
  view_360_url?: string | null;
  stock_quantity?: number | null;
  stock_by_size?: Record<string, number> | null;
  is_featured?: boolean | null;
  is_trending?: boolean | null;
  is_editors_pick?: boolean | null;
  popularity?: number | null;
  keywords?: string | null;
  members_only?: boolean | null;
  publish_at?: string | null;
  unpublish_at?: string | null;
  artist_id?: string | null;
};

const BASE_SELECT =
  "id, name, category, price, image_url, image_urls, description, created_at, delivery_fee";
const FULL_SELECT = `${BASE_SELECT}, occasion, colour, fabric, material, care_instructions, specs, model_height, model_size, video_url, view_360_url, stock_quantity, stock_by_size, is_featured, is_trending, is_editors_pick, popularity, keywords, members_only, publish_at, unpublish_at, artist_id`;

export function isProductLive(product: CatalogProduct) {
  const now = Date.now();
  if (product.publish_at && new Date(product.publish_at).getTime() > now) return false;
  if (product.unpublish_at && new Date(product.unpublish_at).getTime() <= now) return false;
  return true;
}

export function inferOccasion(product: CatalogProduct): string {
  if (product.occasion?.trim()) return product.occasion.trim();
  const haystack = `${product.name} ${product.category ?? ""} ${product.description ?? ""}`.toLowerCase();
  if (/party|evening|night|club/.test(haystack)) return "Parties";
  if (/work|office|tailor|formal/.test(haystack)) return "Work";
  if (/wedding|event|ceremony|special/.test(haystack)) return "Special Events";
  return "Casual";
}

export function inferColour(product: CatalogProduct): string {
  if (product.colour?.trim()) return product.colour.trim();
  const haystack = `${product.name} ${product.description ?? ""}`.toLowerCase();
  const colours = [
    "black",
    "white",
    "navy",
    "blue",
    "green",
    "red",
    "cream",
    "brown",
    "grey",
    "gray",
    "pink",
    "gold",
  ];
  return colours.find((colour) => haystack.includes(colour)) ?? "";
}

export function stockForSize(product: CatalogProduct, size: string) {
  const bySize = product.stock_by_size;
  if (bySize && typeof bySize === "object" && size in bySize) {
    return Number(bySize[size]);
  }
  if (typeof product.stock_quantity === "number") {
    return product.stock_quantity;
  }
  return null;
}

export function isSizeAvailable(product: CatalogProduct, size: string) {
  const stock = stockForSize(product, size);
  return stock === null || stock > 0;
}

export async function loadCatalogProducts(options?: {
  limit?: number;
  category?: string;
}) {
  const run = async (select: string) => {
    let query = supabase
      .from("products")
      .select(select)
      .eq("is_active", true)
      .order("created_at", { ascending: false });
    if (options?.category) query = query.ilike("category", options.category);
    if (options?.limit) query = query.limit(options.limit);
    return query;
  };

  const full = await run(FULL_SELECT);
  if (!full.error) return ((full.data ?? []) as unknown as CatalogProduct[]).filter(isProductLive);
  if (isMissingColumnError(full.error) || isMissingRelationError(full.error)) {
    const fallback = await run(BASE_SELECT);
    if (!fallback.error) return (fallback.data ?? []) as unknown as CatalogProduct[];
    const minimal = await supabase
      .from("products")
      .select("id, name, category, price, image_url, created_at")
      .eq("is_active", true)
      .order("created_at", { ascending: false });
    return (minimal.data ?? []) as unknown as CatalogProduct[];
  }
  return [];
}

export async function loadCatalogProduct(id: string) {
  const full = await supabase
    .from("products")
    .select(FULL_SELECT)
    .eq("id", id)
    .eq("is_active", true)
    .maybeSingle();

  if (!full.error) {
    const product = full.data as unknown as CatalogProduct | null;
    return { product: product && isProductLive(product) ? product : null, error: null };
  }
  if (isMissingColumnError(full.error)) {
    const fallback = await supabase
      .from("products")
      .select("id, name, category, price, image_url, image_urls, description")
      .eq("id", id)
      .eq("is_active", true)
      .maybeSingle();
    return {
      product: (fallback.data as unknown as CatalogProduct | null) ?? null,
      error: fallback.error,
    };
  }
  return { product: null, error: full.error };
}

export function searchCatalog(
  products: CatalogProduct[],
  query: string
) {
  const q = query.trim().toLowerCase();
  if (!q) return products;
  return products.filter((product) => {
    const haystack = [
      product.name,
      product.category,
      product.description,
      product.keywords,
      product.occasion,
      product.colour,
      inferOccasion(product),
      inferColour(product),
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  });
}
