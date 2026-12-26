"use client";

import { formatPriceGhs } from "@/lib/format-price";
import { getDeliveryZone } from "@/lib/delivery";

export function FreeShippingBar({
  subtotal,
  zoneId = "accra",
}: {
  subtotal: number;
  zoneId?: string;
}) {
  const zone = getDeliveryZone(zoneId);
  const threshold = 250;
  const remaining = Math.max(0, threshold - subtotal);
  const progress = Math.min(100, Math.round((subtotal / threshold) * 100));

  return (
    <div className="rounded-2xl bg-[#e8f4fc] px-3 py-2 text-xs text-[#06243d]">
      <p>Central Region customers get Free Delivery (GHS 0). Studio self-pickup is also GHS 0.</p>
      {zone.fee === 0 ? null : remaining === 0 ? (
        <p className="mt-1">You unlocked the Accra studio delivery credit on this bag.</p>
      ) : (
        <p className="mt-1">
          Add {formatPriceGhs(remaining)} more to unlock free Accra delivery. Other Ghana regions still use zone fees.
        </p>
      )}
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white">
        <div className="h-full bg-[#0d5ea8]" style={{ width: `${progress}%` }} />
      </div>
    </div>
  );
}
