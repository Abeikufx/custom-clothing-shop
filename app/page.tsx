"use client";

import Link from "next/link";
import { useShoppingBag } from "@/lib/shopping-bag";

export default function Home() {
  const { items: bagItems } = useShoppingBag();
  return (
    <main className="min-h-screen bg-[#f7f3eb] text-[#29251f]">
      <div className="bg-[#343d30] px-4 py-2 text-center text-xs tracking-wide text-white">
        Thoughtfully made in Ghana · Orders crafted with care
      </div>

      <header className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5 sm:px-10">
        <Link href="/" className="font-serif text-2xl tracking-tight">
          MARS & <span className="italic">CO.</span>
        </Link>

        <nav className="hidden items-center gap-8 text-sm md:flex">
          <Link href="/collection" className="transition hover:text-[#967c5c]">
            The collection
          </Link>
          <Link href="/artist-merch" className="transition hover:text-[#967c5c]">
            Artist Merch
          </Link>
          <Link href="/footballers" className="transition hover:text-[#967c5c]">
            Footballers
          </Link>
          <a href="#made-for-you" className="transition hover:text-[#967c5c]">
            Made for you
          </a>
          <a href="#story" className="transition hover:text-[#967c5c]">
            Our approach
          </a>
        </nav>

        <div className="flex items-center gap-4">
          <Link
            href="/account"
            className="text-sm underline underline-offset-4"
          >
            Sign in
          </Link>
          <Link
            href="/bag"
            className="rounded-full border border-[#29251f]/25 px-4 py-2 text-sm transition hover:bg-[#29251f] hover:text-white"
            aria-label={`Shopping bag with ${bagItems.length} items`}
          >
            Bag ({bagItems.length})
          </Link>
        </div>
      </header>

      <section className="mx-auto grid max-w-7xl gap-10 px-6 pb-16 pt-8 sm:px-10 md:grid-cols-[1fr_0.9fr] md:items-center md:pb-24 md:pt-12">
        <div className="max-w-xl">
          <p className="text-xs uppercase tracking-[0.24em] text-[#806d53]">
            Ghanaian style, made personal
          </p>
          <h1 className="mt-5 font-serif text-5xl leading-[1.08] tracking-tight sm:text-6xl lg:text-7xl">
            Clothes that feel like <span className="italic">you.</span>
          </h1>
          <p className="mt-6 max-w-md text-base leading-7 text-[#6b655c]">
            Thoughtful everyday pieces and custom designs, made with care and
            inspired by the way we live.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <a
              href="/collection"
              className="rounded-full bg-[#343d30] px-7 py-3.5 text-sm text-white transition hover:bg-[#252c22]"
            >
              Explore the collection
            </a>
            <a
              href="#made-for-you"
              className="text-sm underline decoration-[#b6a58d] underline-offset-4 transition hover:text-[#806d53]"
            >
              Create something custom
            </a>
          </div>
          <p className="mt-10 text-xs uppercase tracking-[0.16em] text-[#8b8174]">
            Designed with intention · Made to be worn often
          </p>
        </div>

        <div className="relative mx-auto w-full max-w-xl">
          <div className="absolute -left-3 top-8 h-4/5 w-4/5 rounded-[2rem] bg-[#ded3c1] sm:-left-5" />
          <div className="relative ml-5 overflow-hidden rounded-[2rem] bg-[#e8dfd1] sm:ml-8">
            <img
              src="/dress.svg"
              alt="A featured Adwoa Atelier design"
              className="h-[390px] w-full object-cover sm:h-[500px]"
            />
            <div className="absolute bottom-5 left-5 rounded-2xl bg-[#f7f3eb]/95 px-5 py-4 shadow-sm">
              <p className="text-xs uppercase tracking-[0.18em] text-[#806d53]">
                Made for your everyday
              </p>
              <p className="mt-1 font-serif text-xl">Adwoa Atelier</p>
            </div>
          </div>
          <span className="absolute -right-2 top-5 flex h-20 w-20 rotate-6 items-center justify-center rounded-full bg-[#b46e4d] text-center font-serif text-sm leading-tight text-white sm:-right-4">
            Made
            <br />
            with care
          </span>
        </div>
      </section>

      <section className="border-y border-[#29251f]/10 bg-[#eee8dd]">
        <div className="mx-auto grid max-w-7xl gap-6 px-6 py-6 text-center text-sm text-[#625b50] sm:grid-cols-3 sm:px-10">
          <p>Designed in Ghana</p>
          <p>Made with care</p>
          <p>Created for your everyday</p>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-5 px-6 pt-12 sm:grid-cols-2 lg:grid-cols-3 sm:px-10">
        <Link
          href="/collection"
          className="rounded-3xl border border-[#29251f]/15 bg-white p-8 transition hover:border-[#29251f]/30"
        >
          <p className="text-xs uppercase tracking-[0.2em] text-[#806d53]">
            Shop the collection
          </p>
          <h2 className="mt-3 font-serif text-3xl">The Collection</h2>
          <p className="mt-3 text-sm text-[#625b50]">
            Browse every piece available in the shop.
          </p>
        </Link>
        <Link
          href="/artist-merch"
          className="rounded-3xl bg-[#343d30] p-8 text-white transition hover:bg-[#252c22]"
        >
          <p className="text-xs uppercase tracking-[0.2em] text-[#d4c4a8]">
            Shop the collection
          </p>
          <h2 className="mt-3 font-serif text-3xl">Artist Merch</h2>
          <p className="mt-3 text-sm text-white/75">
            Discover merch inspired by the artists you love.
          </p>
        </Link>
        <Link
          href="/footballers"
          className="rounded-3xl bg-[#ded3c1] p-8 transition hover:bg-[#d4c4a8]"
        >
          <p className="text-xs uppercase tracking-[0.2em] text-[#806d53]">
            Shop the collection
          </p>
          <h2 className="mt-3 font-serif text-3xl">Footballers</h2>
          <p className="mt-3 text-sm text-[#625b50]">
            Find football-inspired styles for fans.
          </p>
        </Link>
      </section>

      <section
        id="made-for-you"
        className="mx-6 overflow-hidden rounded-[2rem] bg-[#343d30] text-white sm:mx-10"
      >
        <div className="mx-auto grid max-w-7xl gap-8 px-7 py-14 sm:px-12 md:grid-cols-[1fr_auto] md:items-center md:py-16">
          <div>
            <p className="text-xs uppercase tracking-[0.24em] text-[#d4c4a8]">
              Your idea, your fit
            </p>
            <h2 className="mt-3 max-w-xl font-serif text-4xl leading-tight sm:text-5xl">
              Something special starts with you.
            </h2>
            <p className="mt-4 max-w-xl text-sm leading-6 text-white/75">
              Tell us what you have in mind and let’s make a piece that feels
              truly yours.
            </p>
          </div>
          <a
            href="/custom-order"
            className="inline-flex w-fit rounded-full bg-[#f7f3eb] px-7 py-3.5 text-sm text-[#29251f] transition hover:bg-white"
          >
            Start a custom order
          </a>
        </div>
      </section>

      <section
        id="story"
        className="mx-auto max-w-7xl px-6 py-16 text-center sm:px-10 sm:py-20"
      >
        <p className="text-xs uppercase tracking-[0.24em] text-[#806d53]">
          The MARS approach
        </p>
        <p className="mx-auto mt-5 max-w-2xl font-serif text-2xl leading-relaxed sm:text-3xl">
          “Good clothes should feel like they belong to you from the very first
          wear.”
        </p>
      </section>

      <footer className="border-t border-[#29251f]/10 px-6 py-8 sm:px-10">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 text-sm text-[#6b655c] sm:flex-row sm:items-center sm:justify-between">
          <Link href="/" className="font-serif text-lg text-[#29251f]">
            MARS & CO.
          </Link>
          <p>© 2026 MARS & CO.</p>
        </div>
      </footer>
    </main>
  );
}