import Link from "next/link";
import { StorefrontHeader } from "@/app/components/storefront-header";
import { StorefrontFooter } from "@/app/components/storefront-footer";

export default function NotFound() {
  return (
    <>
      <StorefrontHeader />
      <main className="min-h-screen bg-[#f7f3eb] px-4 py-16 text-[#29251f] sm:px-6">
        <section className="mx-auto max-w-xl rounded-3xl bg-white p-8 text-center shadow-sm sm:p-12">
          <p className="text-xs uppercase tracking-[0.2em] text-[#806d53]">
            Page not found
          </p>
          <h1 className="mt-3 font-serif text-4xl">This page is not in the collection</h1>
          <p className="mt-4 text-sm leading-6 text-stone-600">
            The link may be outdated, or the page may have moved. Browse the
            current pieces or return home.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link
              href="/collection"
              className="rounded-full bg-[#343d30] px-6 py-3 text-sm text-white hover:bg-[#252c22]"
            >
              Browse collection
            </Link>
            <Link
              href="/"
              className="rounded-full border border-black/20 px-6 py-3 text-sm hover:bg-[#f7f3eb]"
            >
              Return home
            </Link>
          </div>
        </section>
      </main>
      <StorefrontFooter />
    </>
  );
}
