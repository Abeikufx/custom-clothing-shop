"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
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

type FeaturedProduct = {
  id: string;
  name: string;
  category: string;
  price: number;
  image_url: string | null;
};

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
  const { items: bagItems } = useShoppingBag();

  const [featuredProducts, setFeaturedProducts] = useState<FeaturedProduct[]>([]);
  const [featuredLoading, setFeaturedLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [addedId, setAddedId] = useState<string | null>(null);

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
    if (!trimmed) return;
    router.push(`/collection?q=${encodeURIComponent(trimmed)}`);
  };

  function handleQuickAdd(product: FeaturedProduct) {
    const newItem: BagItem = {
      productId: product.id,
      name: product.name,
      category: product.category || "MARS & CO.",
      price: `GHS ${Number(product.price).toFixed(2)}`,
      size: "M",
      image: product.image_url ?? undefined,
    };

    saveShoppingBag([...bagItems, newItem]);
    setAddedId(product.id);
    window.setTimeout(() => {
      setAddedId((prev) => (prev === product.id ? null : prev));
    }, 1500);
  }

  const nextSlide = () =>
    setCurrentSlide((prev) => (prev + 1) % HERO_SLIDES.length);
  const prevSlide = () =>
    setCurrentSlide((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);

  const slide = HERO_SLIDES[currentSlide];

  return (
    <main className="min-h-screen bg-[#f7f3eb] text-[#29251f]">
      {/* Top Announcement Bar */}
      <div className="bg-[#343d30] px-4 py-2 text-center text-xs tracking-wide text-white">
        Thoughtfully made in Ghana · Delivered across Ghana · Orders crafted with care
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
                  className="w-full min-w-0 bg-transparent text-xs text-[#29251f] placeholder:text-[#806d53]/70 outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search"
                    className="text-[11px] text-[#806d53] hover:text-[#29251f]"
                  >
                    ✕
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
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search clothes, artist merch, football styles..."
              className="w-full rounded-full border border-[#29251f]/20 bg-white px-5 py-2 text-sm outline-none transition focus:border-[#343d30]"
            />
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
        <nav className="border-t border-[#29251f]/5 bg-[#eee8dd]/70">
          <div className="mx-auto flex max-w-7xl items-center gap-3 overflow-x-auto px-4 py-2.5 sm:px-10">
            {QUICK_CATEGORIES.map((cat) => (
              <Link
                key={cat.href}
                href={cat.href}
                className="shrink-0 rounded-full bg-white/80 px-4 py-1.5 text-xs font-medium text-[#29251f] transition hover:bg-[#343d30] hover:text-white"
              >
                {cat.label}
              </Link>
            ))}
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
                {slide.ctaText} →
              </Link>
            </div>

            <div className="hidden justify-center md:flex">
              <img
                src={slide.image}
                alt={slide.title}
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
            ‹
          </button>
          <button
            type="button"
            onClick={nextSlide}
            aria-label="Next slide"
            className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/25 text-lg text-white transition hover:bg-black/50"
          >
            ›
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
            Shop all products →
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