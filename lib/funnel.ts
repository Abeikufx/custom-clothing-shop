import { supabase } from "@/lib/supabase";
import { readAttribution, sessionId } from "@/lib/attribution";

export async function trackFunnel(
  eventName: "product_view" | "add_to_cart" | "checkout_start" | "order_paid",
  extras?: { productId?: string; orderId?: string }
) {
  try {
    const attribution = readAttribution();
    await supabase.rpc("record_funnel_event", {
      p_event_name: eventName,
      p_session_id: sessionId(),
      p_product_id: extras?.productId ?? null,
      p_order_id: extras?.orderId ?? null,
      p_utm_source: attribution.utm_source ?? null,
      p_utm_medium: attribution.utm_medium ?? null,
      p_utm_campaign: attribution.utm_campaign ?? null,
      p_referral_code: attribution.ref ?? null,
    });
  } catch {
    // Analytics must never block shopping.
  }
}
