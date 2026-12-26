"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { StorefrontHeader } from "@/app/components/storefront-header";
import { StorefrontFooter } from "@/app/components/storefront-footer";
import { supabase } from "@/lib/supabase";
import { accountHref } from "@/lib/safe-path";
import {
  formatPriceGhs,
  getBagItemKey,
  isClothingSize,
  saveShoppingBag,
  useShoppingBag,
} from "@/lib/shopping-bag";
import {
  isMissingAuthSession,
  toDiscountErrorMessage,
  toUserFacingError,
} from "@/lib/user-facing-error";

export default function CheckoutPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [error, setError] = useState("");
  const [savedOrderId, setSavedOrderId] = useState("");
  const [checkoutStorageKey, setCheckoutStorageKey] = useState("");
  const { items, loaded: bagLoaded } = useShoppingBag();

  useEffect(() => {
    let cancelled = false;

    async function loadCheckout() {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (cancelled) return;

      if (!user) {
        if (authError && !isMissingAuthSession(authError)) {
          console.error("Could not confirm checkout sign-in:", authError);
        }
        router.replace(accountHref("/checkout", "checkout"));
        return;
      }

      const storageKey = `mars-co-checkout-order:${user.id}`;
      setCheckoutStorageKey(storageKey);

      try {
        const existingOrderId =
          window.localStorage.getItem(storageKey) ||
          window.sessionStorage.getItem(storageKey);
        if (existingOrderId) {
          window.localStorage.setItem(storageKey, existingOrderId);
        }
        window.sessionStorage.removeItem(storageKey);
        if (existingOrderId) setSavedOrderId(existingOrderId);
      } catch (storageError) {
        console.error("Could not restore the saved checkout order:", storageError);
        setError("Could not restore your saved checkout. Keep this page open to retry.");
      }

      if (!cancelled) setLoading(false);
    }

    void loadCheckout();

    return () => {
      cancelled = true;
    };
  }, [router]);

  const estimatedTotal = items.reduce((total, item) => {
    const amount = item.price?.replace(/,/g, "").match(/[\d.]+/)?.[0];
    return total + Number(amount || 0);
  }, 0);

  const [discountInput, setDiscountInput] = useState("");
  const [discountCode, setDiscountCode] = useState("");
  const [discount, setDiscount] = useState(0);
  const [discountMessage, setDiscountMessage] = useState("");
  const [discountBasis, setDiscountBasis] = useState(estimatedTotal);

  if (discountBasis !== estimatedTotal) {
    setDiscountBasis(estimatedTotal);
    setDiscountCode("");
    setDiscount(0);
    setDiscountMessage("");
  }

  async function applyCode() {
    const code = discountInput.trim().toUpperCase();
    if (!code) {
      setDiscountMessage("Enter a discount code.");
      return;
    }

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError && !isMissingAuthSession(authError)) {
      setDiscountCode("");
      setDiscount(0);
      setDiscountMessage("Could not confirm your sign-in. Please sign in and try again.");
      return;
    }

    if (!user) {
      setDiscountCode("");
      setDiscount(0);
      setDiscountMessage("Sign in to apply a discount code.");
      return;
    }

    const { data, error } = await supabase.rpc("discount_for_bag", {
      p_code: code,
      p_ids: items.map((i) => i.productId).filter(Boolean),
    });
    setDiscountCode(error ? "" : code);
    setDiscount(error ? 0 : Number(data));
    setDiscountMessage(
      error ? toDiscountErrorMessage(error, true) : code + " applied."
    );
  }

  const [deliveryFeeResult, setDeliveryFeeResult] = useState<{
    productIds: string;
    fee: number;
  } | null>(null);
  const productIds = items.map((item) => item.productId).filter(Boolean).join(",");
  const deliveryFee =
    deliveryFeeResult?.productIds === productIds ? deliveryFeeResult.fee : null;

  useEffect(() => {
    let active = true;
    if (!productIds) return;

    async function loadDeliveryFee() {
      const { data, error } = await supabase
        .from("products")
        .select("delivery_fee")
        .in("id", productIds.split(","));
      if (active && !error && data) {
        setDeliveryFeeResult({
          productIds,
          fee: Math.max(0, ...data.map((p) => Number(p.delivery_fee))),
        });
      }
    }

    void loadDeliveryFee();
    return () => {
      active = false;
    };
  }, [productIds]);

  async function initializePayment(orderId: string) {
    const paymentResponse = await fetch("/api/paystack/initialize", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ orderId }),
    });

    const paymentResult = await paymentResponse.json();

    if (!paymentResponse.ok) {
      throw new Error(
        paymentResult.error ||
          "The order was saved, but payment could not be initialized."
      );
    }

    if (!paymentResult.authorizationUrl) {
      throw new Error("Paystack did not return a payment link.");
    }

    saveShoppingBag([]);
    setSavedOrderId("");
    try {
      if (checkoutStorageKey) {
        window.localStorage.removeItem(checkoutStorageKey);
        window.sessionStorage.removeItem(checkoutStorageKey);
      }
    } catch (storageError) {
      console.error("Could not clear the saved checkout order:", storageError);
    }
    window.location.assign(paymentResult.authorizationUrl);
  }

  async function retrySavedOrder() {
    if (!savedOrderId) return;

    setError("");
    setPlacingOrder(true);

    try {
      await initializePayment(savedOrderId);
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Could not restart payment. Please try again."
      );
      setPlacingOrder(false);
    }
  }

  function startNewOrder() {
    setError("");
    setSavedOrderId("");

    try {
      if (checkoutStorageKey) {
        window.localStorage.removeItem(checkoutStorageKey);
        window.sessionStorage.removeItem(checkoutStorageKey);
      }
    } catch (storageError) {
      console.error("Could not clear the saved checkout order:", storageError);
      setError("Could not clear the saved order in this browser.");
    }
  }

  async function placeOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (items.length === 0) {
      setError("Your bag is empty.");
      return;
    }

    const formData = new FormData(event.currentTarget);
    const customerName = String(formData.get("customerName") || "").trim();
    const phone = String(formData.get("phone") || "").trim();
    const address = String(formData.get("address") || "").trim();
    const city = String(formData.get("city") || "").trim();
    const region = String(formData.get("region") || "").trim();
    const deliveryNotes = String(formData.get("deliveryNotes") || "").trim();

    if (!customerName || !phone || !address || !city || !region) {
      setError("Complete all required delivery fields.");
      return;
    }

    const variantQuantities = new Map<
      string,
      { product_id: string; size: string; quantity: number }
    >();

    for (const item of items) {
      if (!item.productId) {
        setError(
          "An item in your bag needs refreshing. Remove it, then add it again from the homepage."
        );
        return;
      }

      if (!isClothingSize(item.size)) {
        setError(
          "Choose a size for each item in your bag. Remove older items and add them again with a size."
        );
        return;
      }

      const key = getBagItemKey(item);
      const existing = variantQuantities.get(key);
      variantQuantities.set(key, {
        product_id: item.productId,
        size: item.size,
        quantity: (existing?.quantity ?? 0) + 1,
      });
    }

    const orderItems = Array.from(variantQuantities.values());
    const digitalAddress = String(formData.get("digitalAddress") || "").trim().toUpperCase();
    const orderSizeCounts = new Map<string, number>();
    for (const item of items) {
      const line = `- ${item.name} - size ${item.size}`;
      orderSizeCounts.set(line, (orderSizeCounts.get(line) || 0) + 1);
    }
    const orderSizeList = Array.from(orderSizeCounts, ([line, n]) =>
      n > 1 ? `${line} x ${n}` : line
    );
    const orderNotes = [
      `Selected sizes:\n${orderSizeList.join("\n")}`,
      deliveryNotes ? `Delivery notes:\n${deliveryNotes}` : "",
      digitalAddress ? `GhanaPostGPS: ${digitalAddress}` : "",
    ]
      .filter(Boolean)
      .join("\n\n");

    setPlacingOrder(true);

    try {
      const { data: orderId, error: orderError } = await supabase.rpc(
        "create_order",
        {
          p_items: orderItems,
          p_customer_name: customerName,
          p_phone: phone,
          p_address: address,
          p_city: city,
          p_region: region,
          p_delivery_notes: orderNotes,
        }
      );

      if (orderError) {
        throw new Error(
          toUserFacingError(orderError, "Could not place your order. Please try again.")
        );
      }

      if (!orderId) {
        throw new Error("The order was not created. Please try again.");
      }

      const savedOrderId = String(orderId);
      if (discountCode) {
        const { error: discountError } = await supabase.rpc("apply_discount", {
          p_order_id: savedOrderId,
          p_code: discountCode,
        });
        if (discountError) {
          throw new Error(toDiscountErrorMessage(discountError, true));
        }
      }
      setSavedOrderId(savedOrderId);
      try {
        if (checkoutStorageKey) {
          window.localStorage.setItem(checkoutStorageKey, savedOrderId);
          window.sessionStorage.removeItem(checkoutStorageKey);
        }
      } catch (storageError) {
        console.error("Could not persist the saved checkout order:", storageError);
      }

      await initializePayment(savedOrderId);
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Could not start payment. Please try again."
      );
      setPlacingOrder(false);
    }
  }

  if (loading || !bagLoaded) {
    return (
      <>
        <StorefrontHeader showSearch={false} />
        <main className="min-h-screen bg-[#f7f3eb] p-8 text-[#29251f]">
          Loading checkout...
        </main>
        <StorefrontFooter />
      </>
    );
  }

  return (
    <>
      <StorefrontHeader showSearch={false} />
      <main className="min-h-screen bg-[#f7f3eb] px-4 py-8 text-[#29251f] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <div className="mb-6 flex items-center justify-between">
          <p className="text-sm text-stone-600">Secure checkout</p>
          <Link href="/bag" className="text-sm underline underline-offset-4">
            Back to bag
          </Link>
        </div>

        <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
          <section className="rounded-3xl bg-white p-6 sm:p-8">
            <p className="text-xs uppercase tracking-[0.2em] text-[#806d53]">
              Checkout
            </p>
            <h1 className="mt-2 font-serif text-4xl">Delivery details</h1>

            {error && (
              <p className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-700">
                {error}
              </p>
            )}

            {savedOrderId ? (
              <div className="mt-8 rounded-2xl bg-[#eee8dd] p-6">
                <p className="text-sm leading-6">
                  Your order has been saved. Retry payment to continue without
                  creating another order.
                </p>
                <button
                  type="button"
                  onClick={() => void retrySavedOrder()}
                  disabled={placingOrder}
                  className="mt-5 rounded-full bg-[#343d30] px-6 py-3 text-sm text-white disabled:opacity-60"
                >
                  {placingOrder ? "Starting payment..." : "Retry payment"}
                </button>
                <button
                  type="button"
                  onClick={startNewOrder}
                  disabled={placingOrder}
                  className="ml-3 mt-5 rounded-full border border-black/20 px-6 py-3 text-sm disabled:opacity-60"
                >
                  Start a new order
                </button>
              </div>
            ) : items.length === 0 ? (
              <div className="mt-8">
                <p className="text-stone-600">Your bag is empty.</p>
                <Link
                  href="/"
                  className="mt-5 inline-block rounded-full bg-[#343d30] px-6 py-3 text-sm text-white"
                >
                  Browse products
                </Link>
              </div>
            ) : (
              <form onSubmit={placeOrder} className="mt-7 space-y-4">
                <label className="block text-sm">
                  Full name *
                  <input
                    name="customerName"
                    required
                    autoComplete="name"
                    className="mt-2 w-full rounded-xl border border-stone-300 px-4 py-3"
                  />
                </label>

                <label className="block text-sm">
                  Phone number *
                  <input
                    name="phone"
                    required
                    type="tel"
                    autoComplete="tel"
                    placeholder="+233..."
                    className="mt-2 w-full rounded-xl border border-stone-300 px-4 py-3"
                  />
                </label>

                <label className="block text-sm">
                  Delivery address *
                  <textarea
                    name="address"
                    required
                    rows={3}
                    autoComplete="street-address"
                    className="mt-2 w-full rounded-xl border border-stone-300 px-4 py-3"
                  />
                </label>

                <label className="block text-sm">
                  GhanaPostGPS digital address (optional)
                  <input
                    name="digitalAddress"
                    maxLength={20}
                    placeholder="e.g. GA-123-4567"
                    className="mt-2 w-full rounded-xl border border-stone-300 px-4 py-3"
                  />
                </label>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block text-sm">
                    City / Town *
                    <input
                      name="city"
                      required
                      autoComplete="address-level2"
                      className="mt-2 w-full rounded-xl border border-stone-300 px-4 py-3"
                    />
                  </label>

                  <label className="block text-sm">
                    Region *
                    <select
                      name="region"
                      required
                      defaultValue=""
                      className="mt-2 w-full rounded-xl border border-stone-300 px-4 py-3"
                    >
                      <option value="" disabled>
                        Select region
                      </option>
                      <option>Greater Accra</option>
                      <option>Ashanti</option>
                      <option>Central</option>
                      <option>Eastern</option>
                      <option>Western</option>
                      <option>Western North</option>
                      <option>Volta</option>
                      <option>Oti</option>
                      <option>Northern</option>
                      <option>North East</option>
                      <option>Upper East</option>
                      <option>Upper West</option>
                      <option>Bono</option>
                      <option>Bono East</option>
                      <option>Ahafo</option>
                      <option>Savannah</option>
                    </select>
                  </label>
                </div>

                <label className="block text-sm">
                  Delivery notes
                  <textarea
                    name="deliveryNotes"
                    rows={3}
                    placeholder="Landmark, preferred delivery time, or other directions"
                    className="mt-2 w-full rounded-xl border border-stone-300 px-4 py-3"
                  />
                </label>

                <button
                  type="submit"
                  disabled={placingOrder}
                  className="w-full rounded-full bg-[#343d30] px-6 py-3.5 text-sm text-white disabled:opacity-60"
                >
                  {placingOrder ? "Starting payment..." : "Pay with Paystack"}
                </button>
              </form>
            )}
          </section>

          <aside className="h-fit rounded-3xl bg-[#343d30] p-6 text-white">
            <h2 className="font-serif text-2xl">Order summary</h2>

            <ul className="mt-5 divide-y divide-white/15">
              {items.map((item, index) => (
                <li
                  key={`${item.productId ?? item.name}-${index}`}
                  className="flex justify-between gap-4 py-4 text-sm"
                >
                  <span>
                    {item.name}
                    <span className="mt-1 block text-xs text-white/70">
                      Size: {item.size || "not selected"}
                    </span>
                  </span>
                  <span className="shrink-0">{item.price}</span>
                </li>
              ))}
            </ul>

            {!savedOrderId && items.length > 0 && (
              <div className="mt-4 border-t border-white/20 pt-4">
                <div className="flex gap-2">
                  <input
                    value={discountInput}
                    onChange={(e) => setDiscountInput(e.target.value)}
                    placeholder="Discount code"
                    aria-label="Discount code"
                    className="min-w-0 flex-1 rounded-full bg-white px-4 py-2 text-sm text-[#29251f]"
                  />
                  <button type="button" onClick={() => void applyCode()} className="rounded-full bg-[#f7f3eb] px-4 py-2 text-sm font-medium text-[#29251f]">
                    Apply
                  </button>
                </div>
                {discountMessage && <p className="mt-2 text-xs">{discountMessage}</p>}
              </div>
            )}

            <div className="mt-4 space-y-2 border-t border-white/20 pt-5">
              <div className="flex justify-between text-sm">
                <span>Subtotal</span>
                <span>{formatPriceGhs(estimatedTotal)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-sm">
                  <span>Discount</span>
                  <span>- {formatPriceGhs(discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm">
                <span>Delivery</span>
                <span>
                  {deliveryFee === null
                    ? "..."
                    : deliveryFee > 0
                      ? formatPriceGhs(deliveryFee)
                      : "Free"}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Total</span>
                <strong>
                  {deliveryFee === null
                    ? "..."
                    : formatPriceGhs(estimatedTotal - discount + deliveryFee)}
                </strong>
              </div>
            </div>

            <p className="mt-3 text-xs leading-5 text-white/65">
              The final total is calculated using current store prices. <Link href="/delivery-returns" target="_blank" className="mt-4 block rounded-full bg-[#f7f3eb] px-4 py-3 text-center text-sm font-medium text-[#29251f]">Delivery &amp; Returns &rarr;</Link>
            </p>
          </aside>
        </div>
      </div>
      </main>
      <StorefrontFooter />
    </>
  );
}