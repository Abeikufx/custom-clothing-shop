export const SHIPPING_MILESTONES = [
  { id: "packed", label: "Packed" },
  { id: "dispatched", label: "Dispatched" },
  { id: "out_for_delivery", label: "Out for Delivery" },
  { id: "delivered", label: "Delivered" },
] as const;

export function shippingMessage(options: {
  customerName?: string | null;
  orderId: string;
  milestone: string;
  riderName?: string | null;
  eta?: string | null;
}) {
  const name = options.customerName?.split(" ")[0] || "there";
  const rider = options.riderName ? ` Rider ${options.riderName} is assigned.` : "";
  const eta = options.eta ? ` ETA ${options.eta}.` : "";
  return `Hi ${name}, your MARS & CO. order ${options.orderId.slice(0, 8)} is ${options.milestone.replaceAll("_", " ")}.${rider}${eta} Track it in your dashboard.`;
}

export const PICKUP_DETAILS = {
  label: "Studio Self-Pickup (GHS 0)",
  address: "MARS & CO. studio, Accra",
  hours: "Monday–Saturday, 10:00–18:00 GMT",
};

export const DELIVERY_SLOTS = [
  { id: "morning", label: "Morning 9am–12pm" },
  { id: "afternoon", label: "Afternoon 12pm–4pm" },
  { id: "evening", label: "Evening 4pm–7pm" },
] as const;
