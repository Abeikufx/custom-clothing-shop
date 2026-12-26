import Link from "next/link";
import { StorefrontHeader } from "@/app/components/storefront-header";
import { StorefrontFooter } from "@/app/components/storefront-footer";

export const metadata = { title: "Delivery & Returns | MARS & CO." };

const times = [
  { place: "Accra", days: "2 to 3" },
  { place: "Outside Accra", days: "3 to 7" },
];

const steps = [
  "Message us on WhatsApp within 7 days.",
  "Tell us your order number and the size you need.",
  "Keep the item unworn while we arrange the exchange.",
];

const card = "rounded-3xl bg-white p-6 shadow-sm sm:p-8";

export default function DeliveryReturnsPage() {
  return (
    <>
      <StorefrontHeader showSearch={false} />
      <main className="min-h-screen bg-[#f7f3eb] text-[#29251f]">
        <header className="bg-[#343d30] px-4 pb-14 pt-10 text-white sm:px-6">
          <div className="mx-auto max-w-4xl">
            <p className="text-xs uppercase tracking-[0.24em] text-[#d4c4a8]">
              Customer care
            </p>
            <h1 className="mt-3 font-serif text-4xl sm:text-5xl">
              Delivery &amp; Returns
            </h1>
            <p className="mt-4 max-w-md text-white/75">
              What to expect after you order, and how to reach us.
            </p>
          </div>
        </header>

        <div className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6">
          <div className="grid gap-6 sm:grid-cols-2">
            {times.map((t) => (
              <section key={t.place} className={card}>
                <p className="text-xs uppercase tracking-[0.2em] text-[#806d53]">
                  {t.place}
                </p>
                <p className="mt-3 font-serif text-4xl">{t.days} days</p>
                <p className="mt-2 text-sm text-stone-600">
                  Any delivery fee is shown before you pay.
                </p>
              </section>
            ))}
          </div>

          <section className={card}>
            <h2 className="font-serif text-2xl">Size exchanges</h2>
            <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm leading-6 text-stone-700">
              {steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
            <p className="mt-5 text-sm text-stone-600">
              Custom orders cannot be exchanged for size.
            </p>
          </section>

          <section className={card}>
            <h2 className="font-serif text-2xl">Refunds</h2>
            <p className="mt-3 text-sm leading-6 text-stone-700">
              We refund when an item is faulty or wrong, or when we cannot
              supply it.
            </p>
          </section>

          <section className="rounded-3xl bg-[#29251f] p-8 text-center text-white">
            <h2 className="font-serif text-2xl">Need help?</h2>
            <div className="mt-5 flex flex-wrap justify-center gap-3 text-sm">
              <a
                href="https://wa.me/233533611142"
                className="rounded-full bg-[#f7f3eb] px-6 py-3 font-medium text-[#29251f] transition hover:bg-white"
              >
                WhatsApp us
              </a>
              <a
                href="tel:+233533611142"
                className="rounded-full border border-white/30 px-6 py-3 transition hover:bg-white/10"
              >
                Call 0533611142
              </a>
              <a
                href="mailto:skifx33@gmail.com"
                className="rounded-full border border-white/30 px-6 py-3 transition hover:bg-white/10"
              >
                Email us
              </a>
            </div>
          </section>

          <p className="text-center text-sm text-stone-600">
            <Link href="/collection" className="underline underline-offset-4">
              Continue shopping
            </Link>
          </p>
        </div>
      </main>
      <StorefrontFooter />
    </>
  );
}
