import Link from "next/link";

export default function OfflinePage() {
  return (
    <main className="sea-page flex min-h-screen items-center justify-center px-4 text-[#06243d]">
      <section className="max-w-md rounded-3xl bg-white p-8 text-center">
        <p className="text-xs uppercase tracking-[0.2em] text-[#0d5ea8]">Offline</p>
        <h1 className="mt-2 font-serif text-4xl">You are off the tide</h1>
        <p className="mt-3 text-sm text-[#2f5270]">
          Recently viewed pieces and your bag stay on this device. Reconnect to finish Ghana checkout with Paystack.
        </p>
        <Link href="/collection" className="mt-6 inline-block rounded-full bg-[#0d5ea8] px-5 py-2.5 text-sm text-white">
          Browse cached collection
        </Link>
      </section>
    </main>
  );
}
