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
  const [filtersOpen, setFiltersOpen] = useState(false);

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

  useEffect(() => {
    const root = document.documentElement;
    if (filtersOpen) {
      root.setAttribute("data-collection-filters-open", "");
      const previousOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        root.removeAttribute("data-collection-filters-open");
        document.body.style.overflow = previousOverflow;
      };
    }
    root.removeAttribute("data-collection-filters-open");
    return undefined;
  }, [filtersOpen]);

  useEffect(() => {
    if (!filtersOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setFiltersOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [filtersOpen]);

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
  const activeFilterCount = [
    Boolean(searchTerm),
    Boolean(imageProfile),
    selectedCategory !== "All",
    Boolean(occasion),
    Boolean(colour),
    Boolean(size),
    availableOnly,
    maxPrice < 500,
    sort !== "newest",
  ].filter(Boolean).length;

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

  function submitSearch() {
    router.push(
      searchInput.trim()
        ? `/collection?q=${encodeURIComponent(searchInput.trim())}`
        : "/collection"
    );
  }

  function clearFilters() {
    setSearchInput("");
    setSelectedCategory("All");
    setOccasion("");
    setColour("");
    setSize("");
    setAvailableOnly(false);
    setMaxPrice(priceCeiling);
    setSort("newest");
    setImageProfile(null);
    setImageError("");
    setVisible(12);
    router.push("/collection");
  }

  const searchField = (
    <label className="text-sm lg:col-span-2">
      Search
      <input
        value={searchInput}
        onChange={(event) => setSearchInput(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") submitSearch();
        }}
        placeholder="Name, category, keyword"
        className="mt-2 w-full rounded-xl border border-[#0d6e8a]/20 px-4 py-3"
      />
    </label>
  );

  const imageSearchField = (
    <label className="text-sm">
      Search by image
      <input
        type="file"
        accept="image/*"
        onChange={(event) => void handleImageSearch(event.target.files?.[0])}
        className="mt-2 w-full rounded-xl border border-dashed border-[#0d6e8a]/30 bg-[#eef6f9] px-3 py-2 text-xs text-[#0c2430] file:mr-3 file:rounded-full file:border-0 file:bg-[#0d6e8a] file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-white"
      />
    </label>
  );

  const sortField = (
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
  );

  const priceField = (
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
  );

  const sizeField = (
    <label className="text-sm">
      Size
      <select value={size} onChange={(event) => setSize(event.target.value)} className="mt-2 w-full rounded-xl border border-[#0d6e8a]/20 px-4 py-3">
        <option value="">Any size</option>
        {clothingSizes.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
    </label>
  );

  const stockField = (
    <label className="flex items-center gap-2 self-end text-sm">
      <input
        type="checkbox"
        checked={availableOnly}
        onChange={(event) => setAvailableOnly(event.target.checked)}
      />
      In stock only
    </label>
  );

  return (
    <>
      <StorefrontHeader />
      <main data-collection-page className="min-h-screen pb-32 text-[#0c2430] sm:pb-10">
        <section className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
          <p className="text-xs uppercase tracking-[0.24em] text-[#0d6e8a]">Storefront</p>
          <h1 className="mt-2 font-serif text-4xl sm:text-5xl">Collection</h1>

          <div className="mt-4 rounded-3xl bg-white p-3 shadow-[0_12px_32px_-24px_rgba(7,42,74,0.45)] lg:hidden">
            <label className="block text-sm">
              Search
              <input
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") submitSearch();
                }}
                placeholder="Name, category, keyword"
                className="mt-2 w-full rounded-xl border border-[#0d6e8a]/20 px-4 py-2.5"
              />
            </label>
            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setFiltersOpen(true)}
                aria-expanded={filtersOpen}
                aria-controls="collection-filter-drawer"
                className="inline-flex min-h-11 flex-1 items-center justify-center rounded-full bg-[#0d6e8a] px-4 py-2 text-sm font-medium text-white"
              >
                Filters{activeFilterCount > 0 ? ` · ${activeFilterCount}` : ""}
              </button>
              <label className="sr-only" htmlFor="collection-mobile-sort">
                Sort
              </label>
              <select
                id="collection-mobile-sort"
                value={sort}
                onChange={(event) => setSort(event.target.value)}
                className="min-h-11 min-w-0 flex-1 rounded-full border border-[#0d6e8a]/20 bg-white px-3 py-2 text-sm"
              >
                <option value="newest">Newest</option>
                <option value="oldest">Oldest</option>
                <option value="low">Price: low to high</option>
                <option value="high">Price: high to low</option>
                <option value="popularity">Popularity</option>
              </select>
            </div>
            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={clearFilters}
                className="mt-2 text-xs text-[#0d6e8a] underline underline-offset-2"
              >
                Clear {activeFilterCount} active filter{activeFilterCount === 1 ? "" : "s"}
              </button>
            )}
          </div>

          <div className="mt-6 hidden gap-3 rounded-3xl bg-white p-4 lg:grid lg:grid-cols-4">
            {searchField}
            {imageSearchField}
            {sortField}
            {priceField}
            {sizeField}
            {stockField}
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

          <div
            data-collection-controls
            className="mt-4 flex gap-2 overflow-x-auto pb-1 no-scrollbar lg:mt-6 lg:flex-wrap lg:overflow-visible"
          >
            {CATEGORIES.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={`shrink-0 rounded-full px-4 py-2 text-xs font-medium ${
                  selectedCategory === category ? "bg-[#0d6e8a] text-white" : "bg-white"
                }`}
              >
                {category}
              </button>
            ))}
          </div>

          <div
            data-collection-controls
            className="mt-2 flex gap-2 overflow-x-auto pb-1 no-scrollbar lg:mt-3 lg:flex-wrap lg:overflow-visible"
          >
            <button
              type="button"
              onClick={() => setOccasion("")}
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs ${!occasion ? "bg-[#062033] text-white" : "bg-white"}`}
            >
              All occasions
            </button>
            {OCCASIONS.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setOccasion(item)}
                className={`shrink-0 rounded-full px-3 py-1.5 text-xs ${occasion === item ? "bg-[#062033] text-white" : "bg-white"}`}
              >
                {item}
              </button>
            ))}
          </div>

          <div
            data-collection-controls
            data-collection-colours
            className="mt-2 flex gap-2 overflow-x-auto px-1 py-2 no-scrollbar lg:mt-3 lg:flex-wrap lg:overflow-visible lg:px-0 lg:pb-0"
          >
            {COLOURS.map((item) => (
              <button
                key={item}
                type="button"
                aria-label={`Filter ${item}`}
                onClick={() => setColour(colour === item ? "" : item)}
                className={`h-8 w-8 shrink-0 rounded-full border-2 ${colour === item ? "border-[#062033]" : "border-white"}`}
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
            <div className="mt-6 rounded-3xl bg-white p-10 text-center lg:mt-8">
              <p className="font-serif text-2xl">
                {products.length === 0
                  ? "No pieces are listed yet"
                  : "No pieces match those filters"}
              </p>
            </div>
          ) : (
            <div className="mt-5 grid gap-4 px-1 pb-8 sm:grid-cols-2 sm:px-0 sm:pb-0 lg:mt-8 lg:grid-cols-4">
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
      {filtersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close filters"
            className="absolute inset-0 bg-[#041526]/55"
            onClick={() => setFiltersOpen(false)}
          />
          <div
            id="collection-filter-drawer"
            role="dialog"
            aria-modal="true"
            aria-labelledby="collection-filters-title"
            className="absolute inset-x-0 bottom-0 max-h-[88vh] overflow-y-auto rounded-t-[1.75rem] bg-white p-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl"
          >
            <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-[#0d6e8a]/25" />
            <div className="flex items-center justify-between gap-3">
              <h2 id="collection-filters-title" className="font-serif text-2xl">
                Filters
              </h2>
              <button
                type="button"
                onClick={() => setFiltersOpen(false)}
                className="rounded-full border border-[#0d6e8a]/20 px-3 py-1.5 text-xs"
              >
                Close
              </button>
            </div>
            <div className="mt-4 grid gap-3">
              {imageSearchField}
              {sortField}
              {priceField}
              {sizeField}
              {stockField}
            </div>
            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={clearFilters}
                className="min-h-11 flex-1 rounded-full border border-[#0d6e8a]/20 px-4 py-2 text-sm"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() => setFiltersOpen(false)}
                className="min-h-11 flex-1 rounded-full bg-[#0d6e8a] px-4 py-2 text-sm font-medium text-white"
              >
                Show pieces
              </button>
            </div>
          </div>
        </div>
      )}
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
