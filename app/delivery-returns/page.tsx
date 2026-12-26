import Link from "next/link";

export const metadata = { title: "Delivery & Returns | MARS & CO." };

export default function DeliveryReturnsPage() {
  return (
    <main className="min-h-screen bg-[#f7f3eb] px-6 py-10 text-[#29251f]">
      <div className="mx-auto max-w-2xl space-y-6 leading-7">
        <Link href="/" className="font-serif text-2xl">MARS &amp; CO.</Link>
        <h1 className="font-serif text-4xl">Delivery &amp; Returns</h1>

        <section>
          <h2 className="font-serif text-2xl">Delivery</h2>
          <p>Accra: 2 to 3 days.</p>
          <p>Outside Accra: 3 to 7 days.</p>
          <p>Any delivery fee is shown at checkout before you pay.</p>
        </section>

        <section>
          <h2 className="font-serif text-2xl">Size exchanges</h2>
          <p>You can exchange sizes within 7 days if the item is unworn. Custom orders cannot be exchanged for size.</p>
        </section>

        <section>
          <h2 className="font-serif text-2xl">Refunds</h2>
          <p>We refund when an item is faulty or wrong, or when we cannot supply it.</p>
        </section>

        <section>
          <h2 className="font-serif text-2xl">Contact us</h2>
          <p><a className="underline" href="https://wa.me/233533611142">WhatsApp</a> or call <a className="underline" href="tel:+233533611142">0533611142</a></p>
          <p><a className="underline" href="mailto:skifx33@gmail.com">skifx33@gmail.com</a></p>
        </section>
      </div>
    </main>
  );
}
