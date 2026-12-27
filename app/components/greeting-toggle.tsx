"use client";

import { useSyncExternalStore } from "react";
import { GREETINGS, greetingFor, readGreetingLocale, writeGreetingLocale, type GreetingLocale } from "@/lib/greeting";

function subscribe(onStoreChange: () => void) {
  window.addEventListener("mars-greeting-change", onStoreChange);
  window.addEventListener("storage", onStoreChange);
  return () => {
    window.removeEventListener("mars-greeting-change", onStoreChange);
    window.removeEventListener("storage", onStoreChange);
  };
}

export function GreetingToggle({ inverted = false }: { inverted?: boolean }) {
  const locale = useSyncExternalStore(subscribe, readGreetingLocale, () => "en" as GreetingLocale);

  return (
    <label className={`inline-flex items-center gap-1.5 whitespace-nowrap text-xs ${inverted ? "text-white/80" : "text-[#06243d]"}`}>
      <span className="sr-only">{greetingFor(locale)}</span>
      <select
        aria-label="Ghana greeting language"
        value={locale}
        onChange={(event) => writeGreetingLocale(event.target.value as GreetingLocale)}
        className={`rounded-full border px-2 py-1 ${inverted ? "border-white/20 bg-white/10 text-white" : "border-black/10 bg-white text-[#06243d]"}`}
      >
        {GREETINGS.map((item) => (
          <option key={item.id} value={item.id} className="bg-[#e8f4fc] text-[#06243d]">
            {item.label}
          </option>
        ))}
      </select>
    </label>
  );
}
