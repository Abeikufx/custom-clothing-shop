import type { CatalogProduct } from "@/lib/catalog";
import type { LookbookStory } from "@/lib/wave2-data";

const PLACEHOLDER = /logo\.(png|jpe?g|svg)|\/hero\/campaign\.png/i;

export function isPlaceholderVisual(url: string | null | undefined) {
  const value = url?.trim() ?? "";
  return !value || PLACEHOLDER.test(value);
}

export function editorialProducts(products: CatalogProduct[]) {
  return products.filter((product) => {
    const category = (product.category ?? "").toLowerCase();
    return (
      Boolean(product.image_url?.trim()) &&
      !isPlaceholderVisual(product.image_url) &&
      (category.includes("graphic") || category.includes("artist"))
    );
  });
}

export function lookbookCover(
  story: LookbookStory,
  products: CatalogProduct[],
  index: number
) {
  if (!isPlaceholderVisual(story.cover_url)) return story.cover_url as string;
  const editorial = editorialProducts(products);
  return editorial[index % Math.max(editorial.length, 1)]?.image_url || products.find((product) => product.image_url)?.image_url || "";
}

export function lookbookStoriesFromProducts(
  stories: LookbookStory[],
  products: CatalogProduct[]
): LookbookStory[] {
  const editorial = editorialProducts(products);
  const fromStories = stories.map((story, index) => ({
    ...story,
    cover_url: lookbookCover(story, products, index),
  }));
  const extras = editorial
    .filter((product) => !fromStories.some((story) => story.cover_url === product.image_url))
    .map((product) => ({
      id: `product-${product.id}`,
      slug: product.id,
      title: product.name.replace(/ Tee$/i, ""),
      season: product.category || "Artist Merch",
      cover_url: product.image_url,
    }));
  return [...fromStories, ...extras];
}
