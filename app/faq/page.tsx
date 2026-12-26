import { StorefrontHeader } from "@/app/components/storefront-header";
import { StorefrontFooter } from "@/app/components/storefront-footer";
import { StorefrontFaqSection } from "@/app/components/storefront-faq-section";

export const metadata = { title: "FAQ | MARS & CO." };

export default function FaqPage() {
  return (
    <>
      <StorefrontHeader />
      <main className="min-h-screen">
        <section className="bg-[#062033] px-4 py-14 text-white">
          <div className="mx-auto max-w-4xl">
            <p className="text-xs uppercase tracking-[0.22em] text-[#7ed0e4]">Client care</p>
            <h1 className="mt-3 font-serif text-4xl">Frequently asked questions</h1>
          </div>
        </section>
        <StorefrontFaqSection />
      </main>
      <StorefrontFooter />
    </>
  );
}
