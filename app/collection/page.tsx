"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ProductCard } from "@/app/components/product-card";
import { StorefrontHeader } from "@/app/components/storefront-header";
import { StorefrontFooter } from "@/app/components/storefront-footer";
import { QuickViewModal } from "@/app/components/quick-view-modal";
import { CompareDrawer } from "@/app/components/compare-drawer";
import { ProductGridSkeleton } from "@/app/components/skeleton";
import { lowStockLabel } from "@/lib/low-stock";
import {
  clothingSizes,
  formatPriceGhs,
  saveShoppingBag,
  useShoppingBag,
  type BagItem,
} from "@/lib/shopping-bag";
import {
  inferColour,
  inferOccasion,
  isSizeAvailable,
  loadCatalogProducts,
  OCCASIONS,
  searchCatalog,
  type CatalogProduct,
} from "@/lib/catalog";
import { unavailableSizesFor } from "@/lib/quick-add";
import {
  extractImageSearchProfile,
  productMatchesImageSearch,
  type ImageSearchProfile,
} from "@/lib/image-search";

const CATEGORIES = ["All", "Ready to Wear", "Graphic Tees", "Artist Merch", "Footballers", "Custom Orders"];
const COLOURS = ["black", "white", "navy", "blue", "green", "red", "cream", "brown", "grey"];

function CollectionContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { items: bagItems } = useShoppingBag();
  const initialQuery = searchParams.get("q") ?? "";
  const initialOccasion = searchParams.get("occasion") ?? "";
  const initialSort = searchParams.get("sort") ?? "newest";

  const [products, setProducts] = useState<CatalogProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchInput, setSearchInput] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [occasion, setOccasion] = useState(initialOccasion);
  const [colour, setColour] = useState("");
  const [size, setSize] = useState("");
  const [availableOnly, setAvailableOnly] = useState(false);
  const [maxPrice, setMaxPrice] = useState(500);
  const [sort, setSort] = useState(initialSort);
  const [addedId, setAddedId] = useState<string | null>(null);
  const [sizes, setSizes] = useState<Record<string, string>>({});
  const [quickView, setQuickView] = useState<CatalogProduct | null>(null);
  const [imageProfile, setImageProfile] = useState<ImageSearchProfile | null>(null);
  const [imageError, setImageError] = useState("");
  const [visible, setVisible] = useState(12);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);

  useEffect(() => {
    let active = true;
    void loadCatalogProducts().then((rows) => {
      if (active) {
        setProducts(rows);
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const searchTerm = (searchParams.get("q") ?? searchInput).trim();
  const priceCeiling = Math.max(100, ...products.map((product) => Number(product.price) || 0), 500);

  const filteredProducts = useMemo(() => {
    let rows = searchCatalog(products, searchTerm);
    rows = rows.filter((product) => {
      const matchesCategory =
        selectedCategory === "All" ||
        (product.category ?? "").toLowerCase() === selectedCategory.toLowerCase();
      const matchesOccasion = !occasion || inferOccasion(product) === occasion;
      const matchesColour = !colour || inferColour(product).toLowerCase() === colour;
      const matchesPrice = Number(product.price) <= maxPrice;
      const matchesSize = !size || isSizeAvailable(product, size);
      const matchesAvailability =
        !availableOnly ||
        clothingSizes.some((option) => isSizeAvailable(product, option));
      const matchesImage = !imageProfile || productMatchesImageSearch(product, imageProfile);
      return (
        matchesCategory &&
        matchesOccasion &&
        matchesColour &&
        matchesPrice &&
        matchesSize &&
        matchesAvailability &&
        matchesImage
      );
    });

    return rows.sort((a, b) => {
      if (sort === "oldest") {
        return new Date(a.created_at ?? 0).getTime() - new Date(b.created_at ?? 0).getTime();
      }
      if (sort === "low") return Number(a.price) - Number(b.price);
      if (sort === "high") return Number(b.price) - Number(a.price);
      if (sort === "popularity") return (b.popularity ?? 0) - (a.popularity ?? 0);
      return new Date(b.created_at ?? 0).getTime() - new Date(a.created_at ?? 0).getTime();
    });
  }, [
    availableOnly,
    colour,
    imageProfile,
    maxPrice,
    occasion,
    products,
    searchTerm,
    selectedCategory,
    size,
    sort,
  ]);

  const shownProducts = filteredProducts.slice(0, visible);

  function handleQuickAdd(product: CatalogProduct) {
    const priceNum = Number(product.price);
    saveShoppingBag([
      ...bagItems,
      {
        productId: product.id,
        name: product.name,
        category: product.category || "MARS & CO.",
        priceValue: priceNum,
        price: formatPriceGhs(priceNum),
        size: sizes[product.id] as BagItem["size"],
        image: product.image_url ?? undefined,
      },
    ]);
    setAddedId(product.id);
    window.setTimeout(() => setAddedId((prev) => (prev === product.id ? null : prev)), 1500);
  }

  async function handleImageSearch(file: File | undefined) {
    if (!file) return;
    setImageError("");
    try {
      setImageProfile(await extractImageSearchProfile(file));
      setVisible(12);
    } catch (error) {
      setImageError(error instanceof Error ? error.message : "Could not read that image.");
    }
  }

  return (
    <>
      <StorefrontHeader />
      <main className="min-h-screen pb-28 text-[#0c2430] sm:pb-10">
        <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
          <p className="text-xs uppercase tracking-[0.24em] text-[#0d6e8a]">Storefront</p>
          <h1 className="mt-2 font-serif text-4xl sm:text-5xl">Collection</h1>

          <div className="mt-6 grid gap-3 rounded-3xl bg-white p-4 lg:grid-cols-4">
            <label className="text-sm lg:col-span-2">
              Search
              <input
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    router.push(
                      searchInput.trim()
                        ? `/collection?q=${encodeURIComponent(searchInput.trim())}`
                        : "/collection"
                    );
                  }
                }}
                placeholder="Name, category, keyword"
                className="mt-2 w-full rounded-xl border border-[#0d6e8a]/20 px-4 py-3"
              />
            </label>
            <label className="text-sm">
              Search by image
              <input
                type="file"
                accept="image/*"
                onChange={(event) => void handleImageSearch(event.target.files?.[0])}
                className="mt-2 w-full rounded-xl border border-dashed border-[#0d6e8a]/30 bg-[#eef6f9] px-3 py-2 text-xs text-[#0c2430] file:mr-3 file:rounded-full file:border-0 file:bg-[#0d6e8a] file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-white"
              />
            </label>
            <label className="text-sm">
              Sort
              <select
                value={sort}
                onChange={(event) => setSort(event.target.value)}
                className="mt-2 w-full rounded-xl border border-[#0d6e8a]/20 px-4 py-3"
              >
                <option value="newest">Newest</option>
                <option value="oldest">Oldest</option>
                <option value="low">Price: low to high</option>
                <option value="high">Price: high to low</option>
                <option value="popularity">Popularity</option>
              </select>
            </label>
            <label className="text-sm lg:col-span-2">
              Max price: {formatPriceGhs(maxPrice)}
              <input
                type="range"
                min={0}
                max={priceCeiling}
                value={Math.min(maxPrice, priceCeiling)}
                onChange={(event) => setMaxPrice(Number(event.target.value))}
                className="mt-3 w-full"
              />
            </label>
            <label className="text-sm">
              Size
              <select value={size} onChange={(event) => setSize(event.target.value)} className="mt-2 w-full rounded-xl border border-[#0d6e8a]/20 px-4 py-3">
                <option value="">Any size</option>
                {clothingSizes.map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-2 self-end text-sm">
              <input
                type="checkbox"
                checked={availableOnly}
                onChange={(event) => setAvailableOnly(event.target.checked)}
              />
              In stock only
            </label>
          </div>

          {imageProfile && (
            <p className="mt-3 text-sm text-[#4d6a78]">
              Image search matched {imageProfile.colourName} tones ({imageProfile.hex}).{" "}
              <button type="button" className="underline" onClick={() => setImageProfile(null)}>
                Clear image search
              </button>
            </p>
          )}
          {imageError && <p className="mt-3 text-sm text-red-700">{imageError}</p>}

          <div className="mt-6 flex flex-wrap gap-2">
            {CATEGORIES.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={`rounded-full px-4 py-2 text-xs font-medium ${
                  selectedCategory === category ? "bg-[#0d6e8a] text-white" : "bg-white"
                }`}
              >
                {category}
              </button>
            ))}
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setOccasion("")}
              className={`rounded-full px-3 py-1.5 text-xs ${!occasion ? "bg-[#062033] text-white" : "bg-white"}`}
            >
              All occasions
            </button>
            {OCCASIONS.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setOccasion(item)}
                className={`rounded-full px-3 py-1.5 text-xs ${occasion === item ? "bg-[#062033] text-white" : "bg-white"}`}
              >
                {item}
              </button>
            ))}
          </div>

          <div className="mt-3 flex flex-wrap gap-2 pb-4 sm:pb-0">
            {COLOURS.map((item) => (
              <button
                key={item}
                type="button"
                aria-label={`Filter ${item}`}
                onClick={() => setColour(colour === item ? "" : item)}
                className={`h-8 w-8 rounded-full border-2 ${colour === item ? "border-[#062033]" : "border-white"}`}
                style={{
                  background:
                    item === "cream" ? "#f3ead7" : item === "navy" ? "#062033" : item,
                }}
              />
            ))}
          </div>

          {loading ? (
            <ProductGridSkeleton />
          ) : filteredProducts.length === 0 ? (
            <div className="mt-8 rounded-3xl bg-white p-10 text-center">
              <p className="font-serif text-2xl">
                {products.length === 0
                  ? "No pieces are listed yet"
                  : "No pieces match those filters"}
              </p>
            </div>
          ) : (
            <div className="mt-8 grid gap-4 px-1 pb-20 sm:grid-cols-2 sm:px-0 sm:pb-0 lg:grid-cols-4">
              {shownProducts.map((product) => (
                <div key={product.id} className="space-y-2">
                  {lowStockLabel(product) && (
                    <p className="text-[11px] text-[#0d5ea8]">{lowStockLabel(product)}</p>
                  )}
                  <ProductCard
                    product={product}
                    selectedSize={sizes[product.id] ?? ""}
                    onSizeChange={(next) => setSizes((prev) => ({ ...prev, [product.id]: next }))}
                    onAddToBag={() => handleQuickAdd(product)}
                    unavailableSizes={unavailableSizesFor(product)}
                    bagCount={bagItems.filter((item) => (item.productId ?? item.name) === product.id).length}
                    justAdded={addedId === product.id}
                    onRemoveFromBag={() => {
                      const index = bagItems.findIndex((item) => (item.productId ?? item.name) === product.id);
                      if (index === -1) return;
                      saveShoppingBag(bagItems.filter((_, idx) => idx !== index));
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setQuickView(product)}
                    className="w-full rounded-full border border-[#0d6e8a]/20 bg-white px-4 py-2 text-xs"
                  >
                    Quick view
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setCompareIds((current) =>
                        current.includes(product.id)
                          ? current.filter((id) => id !== product.id)
                          : [...current, product.id].slice(0, 3)
                      )
                    }
                    className="w-full rounded-full border border-[#0d6e8a]/20 bg-white px-4 py-2 text-xs"
                  >
                    {compareIds.includes(product.id) ? "Selected to compare" : "Compare"}
                  </button>
                </div>
              ))}
            </div>
          )}

          {compareIds.length >= 2 && (
            <div className="mt-6 text-center">
              <button
                type="button"
                onClick={() => setCompareOpen(true)}
                className="rounded-full bg-[#072a4a] px-6 py-3 text-sm text-white"
              >
                Compare {compareIds.length} pieces
              </button>
            </div>
          )}

          {!loading && filteredProducts.length > visible && (
            <div className="mt-8 text-center">
              <button
                type="button"
                onClick={() => setVisible((count) => count + 12)}
                className="rounded-full bg-[#0d6e8a] px-6 py-3 text-sm text-white"
              >
                Load more
              </button>
            </div>
          )}
        </section>
      </main>
      <StorefrontFooter />
      {quickView && <QuickViewModal product={quickView} onClose={() => setQuickView(null)} />}
      {compareOpen && (
        <CompareDrawer
          products={products.filter((product) => compareIds.includes(product.id))}
          onClose={() => setCompareOpen(false)}
        />
      )}
    </>
  );
}

export default function CollectionPage() {
  return (
    <Suspense fallback={<main className="min-h-screen p-8 text-sm">Loading collection...</main>}>
      <CollectionContent />
    </Suspense>
  );
}
