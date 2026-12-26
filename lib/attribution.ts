const KEY = "mars-attribution";

export type Attribution = {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  ref?: string;
};

export function readAttribution(): Attribution {
  try {
    return JSON.parse(window.localStorage.getItem(KEY) ?? "{}") as Attribution;
  } catch {
    return {};
  }
}

export function captureAttribution(search: string) {
  const params = new URLSearchParams(search);
  const next: Attribution = { ...readAttribution() };
  const source = params.get("utm_source");
  const medium = params.get("utm_medium");
  const campaign = params.get("utm_campaign");
  const ref = params.get("ref");
  if (source) next.utm_source = source;
  if (medium) next.utm_medium = medium;
  if (campaign) next.utm_campaign = campaign;
  if (ref) next.ref = ref.toUpperCase();
  window.localStorage.setItem(KEY, JSON.stringify(next));
  if (ref) {
    document.cookie = `mars_ref=${encodeURIComponent(ref.toUpperCase())}; path=/; max-age=2592000; samesite=lax`;
  }
  return next;
}

export function sessionId() {
  const key = "mars-session-id";
  let value = window.localStorage.getItem(key);
  if (!value) {
    value = crypto.randomUUID();
    window.localStorage.setItem(key, value);
  }
  return value;
}
