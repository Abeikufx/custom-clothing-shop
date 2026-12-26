export const GREETINGS = [
  { id: "en", label: "English", greeting: "Welcome" },
  { id: "tw", label: "Twi", greeting: "Akwaaba" },
  { id: "gaa", label: "Ga", greeting: "Ojekoo" },
  { id: "ee", label: "Ewe", greeting: "Woezor" },
] as const;

export type GreetingLocale = (typeof GREETINGS)[number]["id"];

const KEY = "mars-greeting-locale";

export function isGreetingLocale(value: string | null | undefined): value is GreetingLocale {
  return GREETINGS.some((item) => item.id === value);
}

export function readGreetingLocale(): GreetingLocale {
  try {
    const stored = window.localStorage.getItem(KEY);
    return isGreetingLocale(stored) ? stored : "en";
  } catch {
    return "en";
  }
}

export function writeGreetingLocale(locale: GreetingLocale) {
  window.localStorage.setItem(KEY, locale);
  window.dispatchEvent(new Event("mars-greeting-change"));
}

export function greetingFor(locale: GreetingLocale) {
  return GREETINGS.find((item) => item.id === locale)?.greeting ?? "Welcome";
}
