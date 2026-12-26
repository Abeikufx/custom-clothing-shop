"use client";



import { StorefrontFooter } from "./components/storefront-footer";

import { StorefrontFaqSection } from "./components/storefront-faq-section";

import { AnnouncementBar } from "./components/announcement-bar";

import { NewsletterSignupSection } from "./components/newsletter-signup-section";

import { CategoryShowcaseSection } from "./components/category-showcase-section";

import { FeaturedCollectionsSection } from "./components/featured-collections-section";

import { EditorialStoriesSection } from "./components/editorial-stories-section";

import Link from "next/link";

import { useEffect, useState } from "react";

import { usePathname, useRouter } from "next/navigation";

import DashboardLink from "@/app/components/dashboard-link";

import StorefrontMobileMenu from "@/app/components/storefront-mobile-menu";

import {

  saveShoppingBag,

  useShoppingBag,

  type BagItem,

} from "@/lib/shopping-bag";

import { supabase } from "@/lib/supabase";

import { CartIcon } from "@/app/components/CartIcon";

import { BrandLogo } from "@/app/components/brand-logo";

import { ProductImage } from "@/app/components/product-image";

import { BestSellersSection } from "./components/best-sellers-section";



type FeaturedProduct = {

  id: string;

  name: string;

  category: string;

  price: number;

  image_url: string | null;

};



const SIZES = ["S", "M", "L", "XL", "2XL"] as const;

type SizeOption = (typeof SIZES)[number];



const HERO_SLIDES = [

  {

    id: 1,

    badge: "LIVE NOW",

    title: "Clothes that feel like you.",

    subtitle: "Thoughtful everyday pieces and custom designs, crafted in Ghana.",

    ctaText: "Explore the collection",

    ctaHref: "/collection",

    bgClass: "bg-[#343d30] text-white",

    image: "/dress.svg",

  },

  {

    id: 2,

    badge: "NEW DROP",

    title: "Artist Merch & Culture.",

    subtitle: "Limited pieces inspired by the artists and sounds you love.",

    ctaText: "Shop Artist Merch",

    ctaHref: "/artist-merch",

    bgClass: "bg-[#29251f] text-white",

    image: "/dress.svg",

  },

  {

    id: 3,

    badge: "MADE FOR YOU",

    title: "Your Idea. Your Fit.",

    subtitle: "Start a custom order and let us bring your exact piece to life.",

    ctaText: "Start a custom order",

    ctaHref: "/custom-order",

    bgClass: "bg-[#b46e4d] text-white",

    image: "/dress.svg",

  },

];



const QUICK_CATEGORIES = [

  { label: "All Pieces", href: "/collection" },

  { label: "Artist Merch", href: "/artist-merch" },

  { label: "Footballers", href: "/footballers" },

  { label: "Custom Orders", href: "/custom-order" },

];



export default function Home() {

  const router = useRouter();

  const pathname = usePathname();

  const { items: bagItems } = useShoppingBag();



  const [featuredProducts, setFeaturedProducts] = useState<FeaturedProduct[]>([]);

  const [featuredLoading, setFeaturedLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState("");

  const [currentSlide, setCurrentSlide] = useState(0);

  const [isPaused, setIsPaused] = useState(false);

  const [addedId, setAddedId] = useState<string | null>(null);

  const [selectedSizes, setSelectedSizes] = useState<Record<string, SizeOption>>({});



  const bagCount = bagItems.length;



  useEffect(() => {

    let active = true;

    async function loadFeaturedProducts() {

      const { data } = await supabase

        .from("products")

        .select("id, name, category, price, image_url")

        .eq("is_active", true)

        .order("created_at", { ascending: false })

        .limit(8);



      if (active) {

        setFeaturedProducts((data ?? []) as FeaturedProduct[]);

        setFeaturedLoading(false);

      }

    }

    void loadFeaturedProducts();

    return () => {

      active = false;

    };

  }, []);



  useEffect(() => {

    if (isPaused) return;

    const timer = setInterval(() => {

      setCurrentSlide((prev) => (prev + 1) % HERO_SLIDES.length);

    }, 5000);

    return () => clearInterval(timer);

  }, [isPaused]);



  const handleSearch = (e: React.FormEvent) => {

    e.preventDefault();

    const trimmed = searchQuery.trim();

    router.push(

      trimmed ? `/collection?q=${encodeURIComponent(trimmed)}` : "/collection"

    );

  };



  function getSelectedSize(productId: string): SizeOption {

    return selectedSizes[productId] ?? "M";

  }



  function handleSelectSize(productId: string, size: SizeOption) {

    setSelectedSizes((prev) => ({ ...prev, [productId]: size }));

  }



  function handleQuickAdd(product: FeaturedProduct) {

    const size = getSelectedSize(product.id);

    const newItem: BagItem = {

      productId: product.id,

      name: product.name,

      category: product.category || "MARS & CO.",

      price: `GHS ${Number(product.price).toFixed(2)}`,

      size,

      image: product.image_url ?? undefined,

    };



    saveShoppingBag([...bagItems, newItem]);

    setAddedId(product.id);

    window.setTimeout(() => {

      setAddedId((prev) => (prev === product.id ? null : prev));

    }, 1500);

  }



  function getProductBagCount(product: FeaturedProduct) {

    return bagItems.filter(

      (item) => (item.productId ?? item.name) === product.id

    ).length;

  }



  function handleRemoveFromBag(product: FeaturedProduct) {

    const size = getSelectedSize(product.id);

    let index = bagItems.findIndex(

      (item) =>

        (item.productId ?? item.name) === product.id &&

        (item.size ?? "M") === size

    );

    if (index === -1) {

      index = bagItems.findIndex(

        (item) => (item.productId ?? item.name) === product.id

      );

    }

    if (index === -1) return;



    saveShoppingBag(bagItems.filter((_, idx) => idx !== index));

  }



  const nextSlide = () =>

    setCurrentSlide((prev) => (prev + 1) % HERO_SLIDES.length);

  const prevSlide = () =>

    setCurrentSlide((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);



  const slide = HERO_SLIDES[currentSlide];



  return (

    <main className="min-h-screen bg-[#f7f3eb] text-[#29251f]">

      <AnnouncementBar />

      {/* Top Announcement Bar */}

      <div className="bg-[#343d30] px-4 py-2 text-center text-xs tracking-wide text-white">

        Thoughtfully made in Ghana Â· Delivered across Ghana Â· Orders crafted with care

      </div>



      {/* Main Header */}

      <header className="border-b border-[#29251f]/10 bg-[#f7f3eb]">

        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2.5 px-4 py-3 sm:gap-4 sm:px-10 sm:py-4">

          <div className="flex min-w-0 flex-1 items-center gap-2.5 md:flex-initial">

            <BrandLogo src="/logo.jpeg" size="lg" showWordmark={false} />



            {/* Mobile Search Bar (beside the logo) */}

            <form onSubmit={handleSearch} className="min-w-0 flex-1 md:hidden">

              <div className="flex items-center gap-1.5 rounded-full border border-[#29251f]/20 bg-white px-3 py-1.5 shadow-sm focus-within:border-[#343d30]">

                <svg

                  xmlns="http://www.w3.org/2000/svg"

                  fill="none"

                  viewBox="0 0 24 24"

                  strokeWidth={1.8}

                  stroke="currentColor"

                  className="h-3.5 w-3.5 shrink-0 text-[#806d53]"

                >

                  <path

                    strokeLinecap="round"

                    strokeLinejoin="round"

                    d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"

                  />

                </svg>

                <input

                  type="text"

                  value={searchQuery}

                  onChange={(e) => setSearchQuery(e.target.value)}

                  placeholder="Search..."

                  aria-label="Search products"

                  className="w-full min-w-0 bg-transparent text-xs text-[#29251f] placeholder:text-[#806d53]/70 outline-none"

                />

                {searchQuery && (

                  <button

                    type="button"

                    onClick={() => setSearchQuery("")}

                    aria-label="Clear search"

                    className="text-[11px] text-[#806d53] hover:text-[#29251f]"

                  >

                    âœ•

                  </button>

                )}

                <button

                  type="submit"

                  className="shrink-0 rounded-full bg-[#343d30] px-2.5 py-1 text-[11px] font-medium text-white transition hover:bg-[#252c22]"

                >

                  Go

                </button>

              </div>

            </form>

          </div>



          {/* Desktop Search Bar */}

          <form

            onSubmit={handleSearch}

            className="hidden max-w-xl flex-1 items-center gap-2 md:flex"

          >

            <div className="flex w-full items-center rounded-full border border-[#29251f]/20 bg-white px-4 py-1.5 focus-within:border-[#343d30]">

              <input

                type="text"

                value={searchQuery}

                onChange={(e) => setSearchQuery(e.target.value)}

                placeholder="Search clothes, artist merch, football styles..."

                aria-label="Search products"

                className="w-full bg-transparent text-sm outline-none"

              />

              {searchQuery && (

                <button

                  type="button"

                  onClick={() => setSearchQuery("")}

                  aria-label="Clear search"

                  className="ml-2 text-xs text-[#806d53] hover:text-[#29251f]"

                >

                  âœ•

                </button>

              )}

            </div>

            <button

              type="submit"

              className="shrink-0 rounded-full bg-[#343d30] px-5 py-2 text-sm text-white transition hover:bg-[#252c22]"

            >

              Search

            </button>

          </form>



          <div className="hidden items-center gap-4 md:flex">

            <DashboardLink />

            <CartIcon count={bagCount} />

          </div>

          <StorefrontMobileMenu bagItemCount={bagCount} />

        </div>



        {/* Category Strip */}

        <nav

          aria-label="Quick categories"

          className="border-t border-[#29251f]/5 bg-[#eee8dd]/70"

        >

          <div className="mx-auto flex max-w-7xl items-center gap-2.5 overflow-x-auto px-4 py-2.5 sm:px-10">

            {QUICK_CATEGORIES.map((cat) => {

              const isActive = pathname === cat.href;

              return (

                <Link

                  key={cat.href}

                  href={cat.href}

                  aria-current={isActive ? "page" : undefined}

                  className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-medium transition ${

                    isActive

                      ? "bg-[#343d30] text-white"

                      : "bg-white/80 text-[#29251f] hover:bg-[#343d30] hover:text-white"

                  }`}

                >

                  {cat.label}

                </Link>

              );

            })}

          </div>

        </nav>

      </header>



      {/* Interactive Hero Carousel */}

      <section className="mx-auto max-w-7xl px-6 pt-6 sm:px-10">

        <div

          onMouseEnter={() => setIsPaused(true)}

          onMouseLeave={() => setIsPaused(false)}

          className={`relative overflow-hidden rounded-[2rem] transition-colors duration-500 ${slide.bgClass}`}

        >

          <div className="grid min-h-[360px] items-center gap-8 px-12 py-12 sm:px-16 md:grid-cols-[1.2fr_0.8fr]">

            <div>

              <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.2em]">

                <span className="h-2 w-2 rounded-full bg-[#ded3c1]" />

                {slide.badge}

              </span>

              <h1 className="mt-5 font-serif text-4xl leading-tight sm:text-5xl lg:text-6xl">

                {slide.title}

              </h1>

              <p className="mt-4 max-w-md text-sm leading-6 text-white/80 sm:text-base">

                {slide.subtitle}

              </p>

              <Link

                href={slide.ctaHref}

                className="mt-7 inline-flex items-center gap-2 rounded-full bg-[#f7f3eb] px-6 py-3 text-sm font-medium text-[#29251f] transition hover:bg-white"

              >

                {slide.ctaText} â†’

              </Link>

            </div>



            <div className="hidden justify-center md:flex">

              <ProductImage

                src={slide.image}

                alt={slide.title}

                fallbackSrc="/dress.svg"

                className="h-72 w-72 rounded-2xl bg-white/10 object-cover p-2 shadow-lg"

              />

            </div>

          </div>



          <button

            type="button"

            onClick={prevSlide}

            aria-label="Previous slide"

            className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/25 text-lg text-white transition hover:bg-black/50"

          >

            â€¹

          </button>

          <button

            type="button"

            onClick={nextSlide}

            aria-label="Next slide"

            className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/25 text-lg text-white transition hover:bg-black/50"

          >

            â€º

          </button>



          <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full bg-black/20 px-3 py-1.5">

            {HERO_SLIDES.map((s, idx) => (

              <button

                key={s.id}

                type="button"

                onClick={() => setCurrentSlide(idx)}

                aria-label={`Go to slide ${idx + 1}`}

                className={`h-2 rounded-full transition-all ${

                  idx === currentSlide

                    ? "w-6 bg-white"

                    : "w-2 bg-white/50 hover:bg-white/80"

                }`}

              />

            ))}

          </div>

        </div>

      </section>



      {/* Fresh From The Studio */}

      <section className="mx-auto max-w-7xl px-6 py-14 sm:px-10">

        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">

          <div>

            <p className="text-xs uppercase tracking-[0.24em] text-[#806d53]">

              Just added

            </p>

            <h2 className="mt-2 font-serif text-3xl sm:text-4xl">

              Fresh from the studio

            </h2>

          </div>

          <Link

            href="/collection"

            className="w-fit text-sm underline decoration-[#b6a58d] underline-offset-4"

          >

            Shop all products â†’

          </Link>

        </div>



        {featuredLoading ? (

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">

            {[1, 2, 3, 4].map((n) => (

              <div key={n} className="animate-pulse">

                <div className="h-72 rounded-[1.5rem] bg-[#e8dfd1]" />

                <div className="mt-3 h-3 w-20 rounded bg-[#ded3c1]" />

                <div className="mt-2 h-5 w-40 rounded bg-[#ded3c1]" />

              </div>

            ))}

          </div>

        ) : featuredProducts.length === 0 ? (

          <p className="mt-8 rounded-2xl border border-[#29251f]/10 p-6 text-sm text-stone-600">

            New products will appear here as they are added.

          </p>

        ) : (

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">

            {featuredProducts.map((product) => {

              const productCount = getProductBagCount(product);

              const selectedSize = getSelectedSize(product.id);



              return (

                <article

                  key={product.id}

                  className="group flex flex-col rounded-[1.5rem] bg-white p-3 shadow-sm transition hover:shadow-md"

                >

                  <Link

                    href={`/products/${product.id}`}

                    className="block overflow-hidden rounded-2xl bg-[#e8dfd1]"

                  >

                    <ProductImage

                      src={product.image_url}

                      alt={product.name}

                      fallbackSrc="/IMG_9221.PNG"

                      className="h-64 w-full object-cover transition duration-500 group-hover:scale-[1.04]"

                    />

                  </Link>

                  <div className="flex flex-1 flex-col justify-between px-1 pb-1 pt-3">

                    <div>

                      <p className="text-[11px] uppercase tracking-[0.16em] text-[#806d53]">

                        {product.category}

                      </p>

                      <div className="mt-1 flex items-start justify-between gap-2">

                        <h3 className="font-serif text-lg leading-snug">

                          <Link

                            href={`/products/${product.id}`}

                            className="hover:text-[#806d53]"

                          >

                            {product.name}

                          </Link>

                        </h3>

                        <span className="shrink-0 text-sm font-medium">

                          GHS {Number(product.price).toFixed(2)}

                        </span>

                      </div>

                    </div>



                    <div className="mt-3 space-y-2">

                      <div

                        role="group"

                        aria-label={`Select size for ${product.name}`}

                        className="flex items-center gap-1"

                      >

                        {SIZES.map((size) => {

                          const active = selectedSize === size;

                          return (

                            <button

                              key={size}

                              type="button"

                              onClick={() => handleSelectSize(product.id, size)}

                              className={`flex-1 rounded-full py-1 text-[11px] font-medium transition ${

                                active

                                  ? "bg-[#29251f] text-white"

                                  : "bg-[#f7f3eb] text-[#6b655c] hover:bg-[#eee8dd] hover:text-[#29251f]"

                              }`}

                            >

                              {size}

                            </button>

                          );

                        })}

                      </div>



                      <div className="flex items-center gap-2">

                        <button

                          type="button"

                          onClick={() => handleQuickAdd(product)}

                          className="flex-1 rounded-full bg-[#343d30] px-4 py-2 text-center text-xs font-medium text-white transition hover:bg-[#252c22]"

                        >

                          {addedId === product.id

                            ? `Added (${selectedSize}) âœ“`

                            : productCount > 0

                              ? `Add ${selectedSize} (${productCount})`

                              : `Add ${selectedSize} to bag`}

                        </button>

                        <Link

                          href={`/products/${product.id}`}

                          className="rounded-full border border-[#29251f]/20 px-3 py-2 text-xs text-[#29251f] transition hover:bg-[#f7f3eb]"

                        >

                          Details

                        </Link>

                      </div>



                      {productCount > 0 && (

                        <button

                          type="button"

                          onClick={() => handleRemoveFromBag(product)}

                          className="w-full rounded-full border border-[#29251f]/15 px-3 py-1.5 text-[11px] font-medium text-[#6b655c] transition hover:border-[#29251f]/35 hover:text-[#29251f]"

                        >

                          Remove from bag

                        </button>

                      )}

                    </div>

                  </div>

                </article>

              );

            })}

          </div>

        )}

      </section>



      {/* Made For You Banner */}

      <section

        id="made-for-you"

        className="mx-6 overflow-hidden rounded-[2rem] bg-[#343d30] text-white sm:mx-10"

      >

        <div className="mx-auto grid max-w-7xl gap-8 px-7 py-14 sm:px-12 md:grid-cols-[1fr_auto] md:items-center">

          <div>

            <p className="text-xs uppercase tracking-[0.24em] text-[#d4c4a8]">

              Your idea, your fit

            </p>

            <h2 className="mt-3 max-w-xl font-serif text-3xl leading-tight sm:text-5xl">

              Something special starts with you.

            </h2>

            <p className="mt-4 max-w-xl text-sm leading-6 text-white/75">

              Tell us what you have in mind and letâ€™s make a piece that feels truly yours.

            </p>

          </div>

          <Link

            href="/custom-order"

            className="inline-flex w-fit rounded-full bg-[#f7f3eb] px-7 py-3.5 text-sm font-medium text-[#29251f] transition hover:bg-white"

          >

            Start a custom order

          </Link>

        </div>

      </section>



      <footer className="mt-16 border-t border-[#29251f]/10 px-6 py-8 sm:px-10">

        <div className="mx-auto flex max-w-7xl flex-col gap-3 text-sm text-[#6b655c] sm:flex-row sm:items-center sm:justify-between">

          <BrandLogo src="/logo.jpeg" size="sm" showWordmark={false} />

          <p>Â© 2026 MARS &amp; CO.</p>

        </div>

      </footer>

          <FeaturedCollectionsSection />

      <CategoryShowcaseSection />

          <EditorialStoriesSection />

          <StorefrontFaqSection />

      <NewsletterSignupSection />
    <>
      </main>
      <StorefrontFooter />
    </>

  );

}

