"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { StorefrontHeader } from "@/app/components/storefront-header";
import { StorefrontFooter } from "@/app/components/storefront-footer";
import { supabase } from "@/lib/supabase";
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
import { isMissingFunctionError } from "@/lib/schema-fallback";
import {
  DELIVERY_ZONES,
  GHANA_REGIONS,
  formatDeliveryFeeLabel,
  getDeliveryZone,
  inferDeliveryZone,
} from "@/lib/delivery";
import { BANK_TRANSFER_DETAILS } from "@/lib/store-contact";
import { bagQualifiesForBundle, bundleDiscountAmount } from "@/lib/bundles";
import { whatsappCartHref } from "@/lib/whatsapp-cart";
import { readConsent, saveConsent } from "@/lib/consent";
import { DELIVERY_SLOTS, PICKUP_DETAILS } from "@/lib/shipping";
import { readAttribution } from "@/lib/attribution";
import { trackFunnel } from "@/lib/funnel";
import { loadCatalogProducts, type CatalogProduct } from "@/lib/catalog";
import { DisplayPrice } from "@/app/components/display-price";

type CheckoutMode = "account" | "guest";
type PaymentMethod = "paystack" | "bank_transfer";

export default function CheckoutPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [error, setError] = useState("");
  const [savedOrderId, setSavedOrderId] = useState("");
  const [guestToken, setGuestToken] = useState("");
  const [checkoutStorageKey, setCheckoutStorageKey] = useState("mars-co-checkout-order:guest");
  const [mode, setMode] = useState<CheckoutMode>("guest");
  const [signedIn, setSignedIn] = useState(false);
  const [zoneId, setZoneId] = useState("accra");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("paystack");
  const [giftCode, setGiftCode] = useState("");
  const [giftBalance, setGiftBalance] = useState(0);
  const [storeCredit, setStoreCredit] = useState(0);
  const [useStoreCredit, setUseStoreCredit] = useState(false);
  const [smsOptIn, setSmsOptIn] = useState(false);
  const [holidayLead, setHolidayLead] = useState(0);
  const [giftMessage, setGiftMessage] = useState("");
  const [whatsappOptIn, setWhatsappOptIn] = useState(false);
  const [cartOptIn, setCartOptIn] = useState(false);
  const [gpsPreview, setGpsPreview] = useState("");
  const [slotDate, setSlotDate] = useState("");
  const [slotWindow, setSlotWindow] = useState("afternoon");
  const [upsells, setUpsells] = useState<CatalogProduct[]>([]);
  const { items, loaded: bagLoaded } = useShoppingBag();

  useEffect(() => {
    let cancelled = false;

    async function loadCheckout() {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (cancelled) return;

      if (authError && !isMissingAuthSession(authError)) {
        console.error("Could not confirm checkout sign-in:", authError);
      }

      void supabase.rpc("public_storefront_flags").then(({ data }) => {
        if (!cancelled && data && typeof data === "object") {
          setHolidayLead(Number((data as { holiday_lead_days?: number; holiday_mode?: boolean }).holiday_mode ? (data as { holiday_lead_days?: number }).holiday_lead_days || 0 : 0));
        }
      });
      if (user) {
        setSignedIn(true);
        setMode("account");
        void supabase.from("profiles").select("store_credit_balance, sms_opt_in").eq("id", user.id).maybeSingle().then(({ data }) => {
          if (!cancelled) {
            setStoreCredit(Number(data?.store_credit_balance ?? 0));
            setSmsOptIn(Boolean(data?.sms_opt_in));
          }
        });
        const storageKey = `mars-co-checkout-order:${user.id}`;
        setCheckoutStorageKey(storageKey);
        restoreSavedOrder(storageKey);
      } else {
        setSignedIn(false);
        setMode("guest");
        restoreSavedOrder("mars-co-checkout-order:guest");
      }

      if (!cancelled) setLoading(false);
      void trackFunnel("checkout_start");
      void loadCatalogProducts({ limit: 8 }).then((rows) => {
        if (!cancelled) {
          setUpsells(
            rows.filter((product) => /graphic|tee|cap|tote/i.test(`${product.category} ${product.name}`)).slice(0, 4)
          );
        }
      });
    }

    void loadCheckout();
    return () => {
      cancelled = true;
    };
  }, []);

  function restoreSavedOrder(storageKey: string) {
    try {
      const existingOrderId =
        window.localStorage.getItem(storageKey) ||
        window.sessionStorage.getItem(storageKey);
      const existingToken = window.localStorage.getItem(`${storageKey}:token`) || "";
      if (existingOrderId) setSavedOrderId(existingOrderId);
      if (existingToken) setGuestToken(existingToken);
    } catch (storageError) {
      console.error("Could not restore the saved checkout order:", storageError);
      setError("Could not restore your saved checkout. Keep this page open to retry.");
    }
  }

  const estimatedTotal = items.reduce((total, item) => {
    const amount = item.priceValue ?? Number(String(item.price ?? "").replace(/[^\d.]/g, ""));
    return total + (Number.isFinite(amount) ? amount : 0);
  }, 0);

  const [discountInput, setDiscountInput] = useState("");
  const [discountCode, setDiscountCode] = useState("");
  const [discount, setDiscount] = useState(0);
  const [discountMessage, setDiscountMessage] = useState("");
  const zone = getDeliveryZone(zoneId);
  const deliveryFee = zone.fee;
  const bundleOff = discount > 0 ? 0 : bundleDiscountAmount(items);
  const creditApplied = useStoreCredit ? Math.min(storeCredit, Math.max(0, estimatedTotal - discount - bundleOff - giftBalance + deliveryFee)) : 0;
  const grandTotal = Math.max(0, estimatedTotal - discount - bundleOff - giftBalance - creditApplied + deliveryFee);

  async function applyCode() {
    const code = discountInput.trim().toUpperCase();
    if (!code) {
      setDiscountMessage("Enter a discount code.");
      return;
    }
    if (!signedIn) {
      setDiscountMessage("Sign in to apply a discount code.");
      return;
    }
    const { data, error: discountError } = await supabase.rpc("discount_for_bag", {
      p_code: code,
      p_ids: items.map((item) => item.productId).filter(Boolean),
    });
    setDiscountCode(discountError ? "" : code);
    setDiscount(discountError ? 0 : Number(data));
    setDiscountMessage(
      discountError ? toDiscountErrorMessage(discountError, true) : `${code} applied.`
    );
  }

  async function initializePayment(orderId: string, token?: string) {
    const paymentResponse = await fetch("/api/paystack/initialize", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId, guestToken: token || undefined }),
    });
    const paymentResult = await paymentResponse.json();
    if (!paymentResponse.ok) {
      throw new Error(paymentResult.error || "The order was saved, but payment could not be initialized.");
    }
    if (!paymentResult.authorizationUrl) {
      throw new Error("Paystack did not return a payment link.");
    }
    saveShoppingBag([]);
    persistOrder("", "");
    window.location.assign(paymentResult.authorizationUrl);
  }

  function persistOrder(orderId: string, token: string) {
    try {
      if (orderId) {
        window.localStorage.setItem(checkoutStorageKey, orderId);
        if (token) window.localStorage.setItem(`${checkoutStorageKey}:token`, token);
      } else {
        window.localStorage.removeItem(checkoutStorageKey);
        window.localStorage.removeItem(`${checkoutStorageKey}:token`);
      }
    } catch (storageError) {
      console.error("Could not persist the saved checkout order:", storageError);
    }
  }

  async function retrySavedOrder() {
    if (!savedOrderId) return;
    setError("");
    setPlacingOrder(true);
    try {
      await initializePayment(savedOrderId, guestToken);
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Could not restart payment. Please try again.");
      setPlacingOrder(false);
    }
  }

  function startNewOrder() {
    setError("");
    setSavedOrderId("");
    setGuestToken("");
    persistOrder("", "");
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
    const email = String(formData.get("email") || "").trim();
    const address = String(formData.get("address") || "").trim();
    const city = String(formData.get("city") || "").trim();
    const region = String(formData.get("region") || "").trim();
    const deliveryNotes = String(formData.get("deliveryNotes") || "").trim();
    const digitalAddress = String(formData.get("digitalAddress") || "").trim().toUpperCase();

    if (!customerName || !phone || !address || !city || !region) {
      setError("Complete all required delivery fields.");
      return;
    }
    if (mode === "guest" && !email) {
      setError("Enter an email address for guest checkout.");
      return;
    }

    const variantQuantities = new Map<string, { product_id: string; size: string; quantity: number }>();
    for (const item of items) {
      if (!item.productId) {
        setError("An item in your bag needs refreshing. Remove it, then add it again from the collection.");
        return;
      }
      if (!isClothingSize(item.size)) {
        setError("Choose a size for each item in your bag.");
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

    const orderNotes = [
      `Delivery zone: ${zone.label} · ${zone.window}`,
      digitalAddress ? `GhanaPostGPS: ${digitalAddress}` : "",
      deliveryNotes ? `Delivery notes:\n${deliveryNotes}` : "",
    ]
      .filter(Boolean)
      .join("\n\n");

    setPlacingOrder(true);

    try {
      let orderId = "";
      let token = "";

      if (mode === "guest") {
        const guest = await supabase.rpc("create_guest_order", {
          p_items: Array.from(variantQuantities.values()),
          p_customer_name: customerName,
          p_phone: phone,
          p_email: email,
          p_address: address,
          p_city: city,
          p_region: region,
          p_delivery_notes: orderNotes,
          p_delivery_zone: zoneId,
          p_digital_address: digitalAddress,
          p_payment_method: paymentMethod,
        });
        if (guest.error) {
          if (isMissingFunctionError(guest.error)) {
            throw new Error("Guest checkout needs the latest store migration. Sign in to place this order.");
          }
          throw new Error(toUserFacingError(guest.error, "Could not place your guest order."));
        }
        const payload = guest.data as { order_id?: string; guest_token?: string } | null;
        orderId = String(payload?.order_id || "");
        token = String(payload?.guest_token || "");
      } else {
        const created = await supabase.rpc("create_order", {
          p_items: Array.from(variantQuantities.values()),
          p_customer_name: customerName,
          p_phone: phone,
          p_address: address,
          p_city: city,
          p_region: region,
          p_delivery_notes: orderNotes,
          p_delivery_zone: zoneId,
          p_digital_address: digitalAddress,
          p_payment_method: paymentMethod,
        });

        if (created.error && isMissingFunctionError(created.error)) {
          const fallback = await supabase.rpc("create_order", {
            p_items: Array.from(variantQuantities.values()),
            p_customer_name: customerName,
            p_phone: phone,
            p_address: address,
            p_city: city,
            p_region: region,
            p_delivery_notes: orderNotes,
          });
          if (fallback.error) {
            throw new Error(toUserFacingError(fallback.error, "Could not place your order. Please try again."));
          }
          orderId = String(fallback.data || "");
        } else if (created.error) {
          throw new Error(toUserFacingError(created.error, "Could not place your order. Please try again."));
        } else {
          orderId = String(created.data || "");
        }

        if (discountCode && orderId) {
          const { error: discountError } = await supabase.rpc("apply_discount", {
            p_order_id: orderId,
            p_code: discountCode,
          });
          if (discountError) throw new Error(toDiscountErrorMessage(discountError, true));
        }
      }

      if (!orderId) throw new Error("The order was not created. Please try again.");

      const attribution = readAttribution();
      await supabase.rpc("attach_order_ops", {
        p_order_id: orderId,
        p_guest_token: token || null,
        p_slot_date: slotDate || null,
        p_slot_window: slotWindow,
        p_utm_source: attribution.utm_source ?? null,
        p_utm_medium: attribution.utm_medium ?? null,
        p_utm_campaign: attribution.utm_campaign ?? null,
        p_referral_code: attribution.ref ?? null,
      });
      if (useStoreCredit && creditApplied > 0) {
        await supabase.rpc("redeem_store_credit", { p_order_id: orderId, p_amount: creditApplied });
      }
      if (smsOptIn) {
        await supabase.from("orders").update({ sms_fallback: true }).eq("id", orderId);
      }
      void supabase.rpc("record_ab_conversion", { p_slug: "homepage-hero-cta", p_session_id: window.localStorage.getItem("mars-session-id") || "guest-session" });

      if (!discountCode && bagQualifiesForBundle(items)) {
        const bundle = await supabase.rpc("apply_bundle_discount", {
          p_order_id: orderId,
          p_guest_token: token || null,
        });
        if (bundle.error && !isMissingFunctionError(bundle.error)) {
          throw new Error(toUserFacingError(bundle.error, "Could not apply the bundle discount."));
        }
      }

      setSavedOrderId(orderId);
      setGuestToken(token);
      persistOrder(orderId, token);

      if (paymentMethod === "bank_transfer") {
        saveShoppingBag([]);
        router.push(
          `/orders/confirmation?order=${encodeURIComponent(orderId)}${
            token ? `&token=${encodeURIComponent(token)}` : ""
          }`
        );
        return;
      }

      await initializePayment(orderId, token);
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Could not start payment. Please try again.");
      setPlacingOrder(false);
    }
  }

  const methods = useMemo(
    () => [
      "MTN Mobile Money",
      "Telecel Cash",
      "AT Money",
      "Debit / Credit cards",
    ],
    []
  );

  if (loading || !bagLoaded) {
    return <main className="min-h-screen p-8">Loading checkout...</main>;
  }

  return (
    <>
      <StorefrontHeader showSearch={false} />
      <main className="min-h-screen px-4 py-8 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-5xl">
          <div className="mb-6 flex items-center justify-between">
            <p className="text-sm text-[#4d6a78]">Secure one-page checkout</p>
            <Link href="/bag" className="text-sm underline underline-offset-4">Back to bag</Link>
          </div>

          <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
            <div className="space-y-6">
            <section className="rounded-3xl bg-white p-6 sm:p-8">
              <p className="text-xs uppercase tracking-[0.2em] text-[#0d6e8a]">Checkout</p>
              <h1 className="mt-2 font-serif text-4xl">Delivery details</h1>

              <div className="mt-5 flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (!signedIn) router.push("/account?next=/checkout");
                    else setMode("account");
                  }}
                  className={`rounded-full px-4 py-2 text-sm ${mode === "account" ? "bg-[#062033] text-white" : "bg-[#eef6f9]"}`}
                >
                  Signed-in checkout
                </button>
                <button
                  type="button"
                  onClick={() => setMode("guest")}
                  className={`rounded-full px-4 py-2 text-sm ${mode === "guest" ? "bg-[#062033] text-white" : "bg-[#eef6f9]"}`}
                >
                  Guest checkout
                </button>
              </div>

              {error && <p className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}

              {savedOrderId ? (
                <div className="mt-8 rounded-2xl bg-[#eef6f9] p-6">
                  <p className="text-sm leading-6">
                    Your order has been saved. Retry payment to continue without creating another order.
                    Payment is confirmed only after Paystack verification.
                  </p>
                  <button type="button" onClick={() => void retrySavedOrder()} disabled={placingOrder} className="mt-5 rounded-full bg-[#0d6e8a] px-6 py-3 text-sm text-white disabled:opacity-60">
                    {placingOrder ? "Starting payment..." : "Retry payment"}
                  </button>
                  <button type="button" onClick={startNewOrder} disabled={placingOrder} className="ml-3 mt-5 rounded-full border border-[#0d6e8a]/20 px-6 py-3 text-sm">
                    Start a new order
                  </button>
                </div>
              ) : items.length === 0 ? (
                <div className="mt-8">
                  <p>Your bag is empty.</p>
                  <Link href="/collection" className="mt-5 inline-block rounded-full bg-[#0d6e8a] px-6 py-3 text-sm text-white">Browse products</Link>
                </div>
              ) : (
                <form onSubmit={placeOrder} className="mt-7 space-y-4">
                  {mode === "guest" && (
                    <label className="block text-sm">
                      Email *
                      <input name="email" type="email" required className="mt-2 w-full rounded-xl border border-[#0d6e8a]/20 px-4 py-3" />
                    </label>
                  )}
                  <label className="block text-sm">
                    Full name *
                    <input name="customerName" required autoComplete="name" className="mt-2 w-full rounded-xl border border-[#0d6e8a]/20 px-4 py-3" />
                  </label>
                  <label className="block text-sm">
                    Phone number *
                    <input name="phone" required type="tel" autoComplete="tel" placeholder="+233..." className="mt-2 w-full rounded-xl border border-[#0d6e8a]/20 px-4 py-3" />
                  </label>
                  <label className="block text-sm">
                    Delivery zone *
                    <select value={zoneId} onChange={(event) => setZoneId(event.target.value)} className="mt-2 w-full rounded-xl border border-[#0d6e8a]/20 px-4 py-3">
                      {DELIVERY_ZONES.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.fee === 0
                            ? `${item.label} · ${item.window}`
                            : `${item.label} · ${formatDeliveryFeeLabel(item.fee)} · ${item.window}`}
                        </option>
                      ))}
                    </select>
                  </label>
                  <p className="text-xs text-[#4d6a78]">Estimated arrival window: {zone.window}{holidayLead > 0 ? ` · holiday processing +${holidayLead} days` : ""}.</p>
                  {zoneId === "pickup" && (
                    <p className="rounded-2xl bg-[#e8f4fc] p-3 text-sm">
                      {PICKUP_DETAILS.address}. Hours: {PICKUP_DETAILS.hours}. Use the studio address below so we can hold your order.
                    </p>
                  )}
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block text-sm">
                      Preferred delivery day
                      <input type="date" min={new Date().toISOString().slice(0, 10)} value={slotDate} onChange={(event) => setSlotDate(event.target.value)} className="mt-2 w-full rounded-xl border border-[#0d6e8a]/20 px-4 py-3" />
                    </label>
                    <label className="block text-sm">
                      Time window
                      <select value={slotWindow} onChange={(event) => setSlotWindow(event.target.value)} className="mt-2 w-full rounded-xl border border-[#0d6e8a]/20 px-4 py-3">
                        {DELIVERY_SLOTS.map((slot) => (
                          <option key={slot.id} value={slot.id}>{slot.label}</option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <label className="block text-sm">
                    Street address and landmark *
                    <textarea name="address" required rows={3} className="mt-2 w-full rounded-xl border border-[#0d6e8a]/20 px-4 py-3" />
                  </label>
                  <label className="block text-sm">
                    GhanaPostGPS digital address
                    <input name="digitalAddress" maxLength={20} placeholder="e.g. GA-123-4567" value={gpsPreview} onChange={(event) => setGpsPreview(event.target.value.toUpperCase())} className="mt-2 w-full rounded-xl border border-[#0d6e8a]/20 px-4 py-3" />
                  </label>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block text-sm">
                      City / Town *
                      <input
                        name="city"
                        required
                        onBlur={(event) => {
                          const regionSelect = event.currentTarget.form?.elements.namedItem("region");
                          const region = regionSelect instanceof HTMLSelectElement ? regionSelect.value : "";
                          setZoneId(inferDeliveryZone(event.target.value, region));
                        }}
                        className="mt-2 w-full rounded-xl border border-[#0d6e8a]/20 px-4 py-3"
                      />
                    </label>
                    <label className="block text-sm">
                      Region *
                      <select
                        name="region"
                        required
                        defaultValue=""
                        onChange={(event) => {
                          const cityInput = event.currentTarget.form?.elements.namedItem("city");
                          const city = cityInput instanceof HTMLInputElement ? cityInput.value : "";
                          setZoneId(inferDeliveryZone(city, event.target.value));
                        }}
                        className="mt-2 w-full rounded-xl border border-[#0d6e8a]/20 px-4 py-3"
                      >
                        <option value="" disabled>Select region</option>
                        {GHANA_REGIONS.map((region) => (
                          <option key={region}>{region}</option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <label className="block text-sm">
                    Delivery directions
                    <textarea name="deliveryNotes" rows={3} placeholder="Landmark, gate colour, preferred time" className="mt-2 w-full rounded-xl border border-[#0d6e8a]/20 px-4 py-3" />
                  </label>

                  <fieldset className="rounded-2xl bg-[#eef6f9] p-4">
                    <legend className="text-sm font-medium">Order updates</legend>
                    <label className="mt-3 flex items-center gap-2 text-sm">
                      <input type="checkbox" checked={whatsappOptIn} onChange={(event) => {
                        setWhatsappOptIn(event.target.checked);
                        saveConsent({ ...readConsent(), whatsapp: event.target.checked });
                      }} />
                      Send WhatsApp order notifications
                    </label>
                    <label className="mt-2 flex items-center gap-2 text-sm">
                      <input type="checkbox" checked={cartOptIn} onChange={(event) => {
                        setCartOptIn(event.target.checked);
                        saveConsent({ ...readConsent(), abandonedCart: event.target.checked });
                      }} />
                      Remind me if I leave items in my bag
                    </label>
                    <label className="mt-2 flex items-center gap-2 text-sm">
                      <input type="checkbox" checked={smsOptIn} onChange={(event) => setSmsOptIn(event.target.checked)} />
                      SMS fallback if WhatsApp updates cannot be delivered
                    </label>
                  </fieldset>

                  <fieldset className="rounded-2xl bg-[#eef6f9] p-4">
                    <legend className="text-sm font-medium">Payment method</legend>
                    <label className="mt-3 flex items-start gap-2 text-sm">
                      <input type="radio" checked={paymentMethod === "paystack"} onChange={() => setPaymentMethod("paystack")} />
                      <span>
                        Paystack
                        <span className="mt-1 block text-xs text-[#4d6a78]">{methods.join(" · ")}</span>
                      </span>
                    </label>
                    <label className="mt-3 flex items-start gap-2 text-sm">
                      <input type="radio" checked={paymentMethod === "bank_transfer"} onChange={() => setPaymentMethod("bank_transfer")} />
                      <span>
                        Bank transfer
                        <span className="mt-1 block text-xs text-[#4d6a78]">
                          {BANK_TRANSFER_DETAILS.bankName}. Status stays pending until the studio verifies the transfer. Screenshots are not treated as payment.
                        </span>
                      </span>
                    </label>
                  </fieldset>

                  <button type="submit" disabled={placingOrder} className="w-full rounded-full bg-[#0d6e8a] px-6 py-3.5 text-sm text-white disabled:opacity-60">
                    {placingOrder
                      ? "Placing order..."
                      : paymentMethod === "bank_transfer"
                        ? "Place order for bank transfer"
                        : "Pay with Paystack"}
                  </button>
                </form>
              )}
            </section>

            {upsells.filter((product) => !items.some((item) => item.productId === product.id)).length > 0 && items.length > 0 && !savedOrderId && (
              <section className="rounded-3xl bg-[#e8f4fc] p-5">
                <h2 className="font-serif text-2xl">Complete Your Order</h2>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {upsells.filter((product) => !items.some((item) => item.productId === product.id)).map((product) => (
                    <button
                      key={product.id}
                      type="button"
                      className="rounded-2xl bg-white p-3 text-left text-sm"
                      onClick={() =>
                        saveShoppingBag([
                          ...items,
                          {
                            productId: product.id,
                            name: product.name,
                            priceValue: Number(product.price),
                            image: product.image_url ?? undefined,
                            size: "M",
                          },
                        ])
                      }
                    >
                      <p className="font-medium">{product.name}</p>
                      <DisplayPrice amount={Number(product.price)} />
                      <span className="mt-2 block text-xs text-[#0d5ea8]">Add</span>
                    </button>
                  ))}
                </div>
              </section>
            )}
            </div>

            <aside className="h-fit rounded-3xl bg-[#062033] p-6 text-white">
              <h2 className="font-serif text-2xl">Order summary</h2>
              <ul className="mt-5 divide-y divide-white/15">
                {items.map((item, index) => (
                  <li key={`${item.productId ?? item.name}-${index}`} className="flex justify-between gap-4 py-4 text-sm">
                    <span>
                      {item.name}
                      <span className="mt-1 block text-xs text-white/70">Size: {item.size || "not selected"}</span>
                    </span>
                    <span>{item.priceValue != null ? formatPriceGhs(item.priceValue) : item.price}</span>
                  </li>
                ))}
              </ul>
              {!savedOrderId && items.length > 0 && (
                <div className="mt-4 border-t border-white/20 pt-4">
                  <div className="flex gap-2">
                    <input value={discountInput} onChange={(event) => setDiscountInput(event.target.value)} placeholder="Discount code" className="min-w-0 flex-1 rounded-full bg-white px-4 py-2 text-sm text-[#0c2430]" />
                    <button type="button" onClick={() => void applyCode()} className="rounded-full bg-[#1aa6c9] px-4 py-2 text-sm">Apply</button>
                  </div>
                  {discountMessage && <p className="mt-2 text-xs">{discountMessage}</p>}
                  <div className="mt-3 flex gap-2">
                    <input value={giftCode} onChange={(event) => setGiftCode(event.target.value)} placeholder="Gift card code" className="min-w-0 flex-1 rounded-full bg-white px-4 py-2 text-sm text-[#0c2430]" />
                    <button type="button" onClick={() => {
                      void supabase.rpc("gift_card_balance", { p_code: giftCode }).then(({ data, error }) => {
                        if (error || data == null) {
                          setGiftBalance(0);
                          setGiftMessage("No active gift card balance found.");
                          return;
                        }
                        setGiftBalance(Math.min(Number(data), estimatedTotal - discount + deliveryFee));
                        setGiftMessage("Gift card applied to this preview total. Final payment is still verified server-side.");
                      });
                    }} className="rounded-full bg-[#1aa6c9] px-4 py-2 text-sm">Apply</button>
                  </div>
                  {giftMessage && <p className="mt-2 text-xs">{giftMessage}</p>}
                  {storeCredit > 0 && (
                    <label className="mt-3 flex items-center gap-2 text-xs">
                      <input type="checkbox" checked={useStoreCredit} onChange={(event) => setUseStoreCredit(event.target.checked)} />
                      Use store credit ({formatPriceGhs(storeCredit)})
                    </label>
                  )}
                </div>
              )}
              <div className="mt-4 space-y-2 border-t border-white/20 pt-5 text-sm">
                <div className="flex justify-between"><span>Subtotal</span><span>{formatPriceGhs(estimatedTotal)}</span></div>
                {discount > 0 && <div className="flex justify-between"><span>Discount</span><span>- {formatPriceGhs(discount)}</span></div>}
                {bundleOff > 0 && <div className="flex justify-between"><span>Bundle 10%</span><span>- {formatPriceGhs(bundleOff)}</span></div>}
                {giftBalance > 0 && <div className="flex justify-between"><span>Gift card</span><span>- {formatPriceGhs(giftBalance)}</span></div>}
                {creditApplied > 0 && <div className="flex justify-between"><span>Store credit</span><span>- {formatPriceGhs(creditApplied)}</span></div>}
                <div className="flex justify-between"><span>Delivery · {zone.label}</span><span>{deliveryFee === 0 ? "Free Delivery — GHS 0" : formatPriceGhs(deliveryFee)}</span></div>
                <div className="flex justify-between text-base"><span>Total</span><strong>{formatPriceGhs(grandTotal)}</strong></div>
                <p className="pt-2 text-xs text-white/70">Display currencies are approximate. Paystack settles every payment in GHS.</p>
                {items.length > 0 && (
                  <a
                    href={whatsappCartHref({
                      items,
                      totalGhs: grandTotal,
                      zone: zone.label,
                      ghanaPostGps: gpsPreview,
                    })}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-3 block rounded-full border border-white/25 px-4 py-3 text-center text-sm"
                  >
                    Order via WhatsApp
                  </a>
                )}
              </div>
            </aside>
          </div>
        </div>
      </main>
      <StorefrontFooter />
    </>
  );
}
