"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import DashboardLink from "@/app/components/dashboard-link";
import StorefrontMobileMenu from "@/app/components/storefront-mobile-menu";
import { useShoppingBag } from "@/lib/shopping-bag";
import { supabase } from "@/lib/supabase";
import { CartIcon } from "@/app/components/CartIcon";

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
  const { items: bagItems, addItem } = useShoppingBag();

  const [featuredProducts, setFeaturedProducts] = useState<FeaturedProduct[]>([]);
  const [featuredLoading, setFeaturedLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [addedId, setAddedId] = useState<string | null>(null);

  const bagCount = bagItems.reduce(
    (sum, item) => sum + (item.quantity ?? 1),
    0
  );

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

  const handleQuickAdd = (product: FeaturedProduct) => {
    addItem({
      id: product.id,
      name: product.name,
      price: Number(product.price),
      image_url: product.image_url,
      quantity: 1,
    });
    setAddedId(product.id);
    setTimeout(() => {
      setAddedId((current) => (current === product.id ? null : current));
    }, 1200);
  };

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
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-4 sm:px-10">
          <Link href="/" className="shrink-0 font-serif text-2xl tracking-tight">
            MARS & <span className="italic">CO.</span>
          </Link>

          {/* Desktop Search Bar */}
          <form