"use client";

import { formatPriceGhs } from "@/lib/format-price";

type InvoiceItem = {
  product_name: string;
  quantity: number;
  unit_price: number;
  size?: string | null;
};

export function InvoicePrint({
  orderId,
  createdAt,
  customerName,
  phone,
  address,
  items,
  total,
  deliveryFee,
  paymentStatus,
}: {
  orderId: string;
  createdAt?: string;
  customerName?: string | null;
  phone?: string | null;
  address?: string | null;
  items: InvoiceItem[];
  total: number;
  deliveryFee?: number | null;
  paymentStatus?: string | null;
}) {
  return (
    <>
      <button
        type="button"
        onClick={() => window.print()}
        className="print-hidden rounded-full border border-[#0d5ea8]/30 px-5 py-2.5 text-sm"
      >
        Print / Save PDF Invoice
      </button>
      <section className="invoice-sheet mt-4 hidden rounded-2xl border border-[#8fb6d4] bg-white p-6 text-sm print:block">
        <p className="font-serif text-3xl">MARS &amp; CO.</p>
        <p className="mt-1 text-xs uppercase tracking-[0.18em] text-[#0d5ea8]">Accra studio invoice</p>
        <p className="mt-4">Order {orderId}</p>
        {createdAt && <p>{new Date(createdAt).toLocaleString()}</p>}
        <p className="mt-3">{customerName}</p>
        <p>{phone}</p>
        <p>{address}</p>
        <ul className="mt-4 divide-y">
          {items.map((item, index) => (
            <li key={index} className="flex justify-between py-2">
              <span>
                {item.quantity} × {item.product_name}
                {item.size ? ` (${item.size})` : ""}
              </span>
              <span>{formatPriceGhs(Number(item.unit_price) * item.quantity)}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 flex justify-between"><span>Delivery</span><span>{formatPriceGhs(Number(deliveryFee ?? 0))}</span></p>
        <p className="mt-1 flex justify-between font-semibold"><span>Total</span><span>{formatPriceGhs(Number(total))}</span></p>
        <p className="mt-2 capitalize">Payment: {paymentStatus || "pending"} · Settled in GHS</p>
      </section>
    </>
  );
}
