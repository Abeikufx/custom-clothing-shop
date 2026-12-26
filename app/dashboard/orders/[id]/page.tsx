import { Suspense } from "react";
import { OrderDetails } from "./order-details";

export default function OrderPage() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-[#f7f3eb] p-8">Loading order...</main>}>
      <OrderDetails />
    </Suspense>
  );
}
