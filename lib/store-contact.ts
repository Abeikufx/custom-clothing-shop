export const STORE_WHATSAPP =
  process.env.NEXT_PUBLIC_CUSTOM_ORDER_WHATSAPP || "233533611142";

export const STORE_PHONE_DISPLAY = "0533611142";
export const STORE_EMAIL = "skifx33@gmail.com";

export function whatsappHref(message: string) {
  return `https://wa.me/${STORE_WHATSAPP}?text=${encodeURIComponent(message)}`;
}

export const BANK_TRANSFER_DETAILS = {
  bankName: process.env.NEXT_PUBLIC_BANK_NAME || "Confirmed by MARS & CO. after you order",
  accountName:
    process.env.NEXT_PUBLIC_BANK_ACCOUNT_NAME || "MARS & CO.",
  accountNumber:
    process.env.NEXT_PUBLIC_BANK_ACCOUNT_NUMBER ||
    "Shared on your confirmation and WhatsApp after checkout",
};
