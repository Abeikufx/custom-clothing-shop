const KEY = "mars-marketing-consent";

export type MarketingConsent = {
  newsletter: boolean;
  whatsapp: boolean;
  abandonedCart: boolean;
};

export const EMPTY_CONSENT: MarketingConsent = {
  newsletter: false,
  whatsapp: false,
  abandonedCart: false,
};

let cachedRaw = "";
let cachedConsent: MarketingConsent = EMPTY_CONSENT;

export function readConsentRaw() {
  try {
    return window.localStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
}

export function parseConsent(raw: string): MarketingConsent {
  if (raw === cachedRaw) return cachedConsent;
  cachedRaw = raw;
  try {
    const stored = JSON.parse(raw || "null");
    cachedConsent = {
      newsletter: Boolean(stored?.newsletter),
      whatsapp: Boolean(stored?.whatsapp),
      abandonedCart: Boolean(stored?.abandonedCart),
    };
  } catch {
    cachedConsent = EMPTY_CONSENT;
  }
  return cachedConsent;
}

export function readConsent(): MarketingConsent {
  return parseConsent(readConsentRaw());
}

export function subscribeConsent(onChange: () => void) {
  window.addEventListener("mars-consent-change", onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener("mars-consent-change", onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function saveConsent(next: MarketingConsent) {
  window.localStorage.setItem(KEY, JSON.stringify(next));
  window.dispatchEvent(new Event("mars-consent-change"));
}
