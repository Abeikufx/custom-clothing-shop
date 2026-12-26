import Link from "next/link";
import { StorefrontHeader } from "@/app/components/storefront-header";
import { StorefrontFooter } from "@/app/components/storefront-footer";

export const metadata = { title: "Quality Promise | MARS & CO." };

const promises = [
  {
    title: "Small-batch make",
    body: "Each run is cut and finished in limited quantities so fit, fabric, and finishing stay consistent.",
  },
  {
    title: "Checked before dispatch",
    body: "Ready-to-wear pieces are inspected for stitching, print, and measurement before they leave the Accra studio.",
  },
  {
    title: "Honest payment status",
    body: "Orders move forward only after Paystack verification or studio-confirmed bank transfer. Customer screenshots never mark an order paid.",
  },
  {
    title: "Aftercare",
    body: "If a piece arrives faulty or incorrect, start a return, refund, or exchange from the aftercare portal.",
  },
];

export default function QualityPromisePage() {
  return (
    <>
      <StorefrontHeader />
      <main className="min-h-screen">
        <section className="bg-[#062033] px-4 py-14 text-white">
          <div className="mx-auto max-w-4xl">
            <p className="text-xs uppercase tracking-[0.22em] text-[#7ed0e4]">The studio standard</p>
            <h1 className="mt-3 font-serif text-4xl">Quality Promise</h1>
            <p className="mt-4 max-w-xl text-white/75">
              MARS & CO. makes clothing meant to be worn hard and kept well.
            </p>
          </div>
        </section>
        <div className="mx-auto grid max-w-4xl gap-4 px-4 py-10 sm:grid-cols-2">
          {promises.map((item) => (
            <section key={item.title} className="rounded-3xl bg-white p-6">
              <h2 className="font-serif text-2xl">{item.title}</h2>
              <p className="mt-3 text-sm leading-6 text-[#4d6a78]">{item.body}</p>
            </section>
          ))}
        </div>
        <p className="pb-12 text-center text-sm">
          <Link href="/returns" className="underline">Open the returns portal</Link>
        </p>
      </main>
      <StorefrontFooter />
    </>
  );
}
