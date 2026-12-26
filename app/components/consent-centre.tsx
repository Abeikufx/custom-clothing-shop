"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import {
  EMPTY_CONSENT,
  parseConsent,
  readConsentRaw,
  saveConsent,
  subscribeConsent,
} from "@/lib/consent";

const SEEN_KEY = "mars-consent-seen";
const SEEN_EVENT = "mars-consent-seen-change";

function readSeen() {
  try {
    return window.localStorage.getItem(SEEN_KEY) === "1";
  } catch {
    return false;
  }
}

function subscribeSeen(onChange: () => void) {
  window.addEventListener(SEEN_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(SEEN_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function ConsentCentre({ forceOpen = false }: { forceOpen?: boolean }) {
  const raw = useSyncExternalStore(subscribeConsent, readConsentRaw, () => "");
  const consent = useMemo(() => (raw ? parseConsent(raw) : EMPTY_CONSENT), [raw]);
  const seen = useSyncExternalStore(subscribeSeen, readSeen, () => true);
  const [prefs, setPrefs] = useState(forceOpen);

  if (!forceOpen && seen && !prefs) return null;

  function persist(next = consent) {
    saveConsent(next);
    window.localStorage.setItem(SEEN_KEY, "1");
    window.dispatchEvent(new Event(SEEN_EVENT));
    setPrefs(false);
  }

  return (
    <div className="fixed inset-x-3 bottom-20 z-40 mx-auto max-w-xl rounded-3xl bg-[#072a4a] p-4 text-sm text-white shadow-2xl sm:bottom-6">
      <p className="font-medium">Ghana Data Protection consent</p>
      <p className="mt-2 text-xs leading-5 text-white/80">
        We use necessary cookies to run checkout, and optional marketing, WhatsApp, and abandoned-bag reminders only with your consent under the Ghana Data Protection Act.
      </p>
      {prefs && (
        <div className="mt-3 space-y-2 text-xs">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={consent.newsletter}
              onChange={(event) => saveConsent({ ...consent, newsletter: event.target.checked })}
            />
            Newsletter and drop notes
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={consent.whatsapp}
              onChange={(event) => saveConsent({ ...consent, whatsapp: event.target.checked })}
            />
            WhatsApp order updates
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={consent.abandonedCart}
              onChange={(event) => saveConsent({ ...consent, abandonedCart: event.target.checked })}
            />
            Abandoned bag reminders
          </label>
        </div>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={() => persist({ newsletter: true, whatsapp: true, abandonedCart: true })} className="rounded-full bg-[#1aa6c9] px-4 py-2 text-xs">
          Accept all
        </button>
        <button type="button" onClick={() => persist(EMPTY_CONSENT)} className="rounded-full border border-white/30 px-4 py-2 text-xs">
          Necessary only
        </button>
        <button type="button" onClick={() => setPrefs((value) => !value)} className="rounded-full px-4 py-2 text-xs underline">
          Preferences
        </button>
      </div>
    </div>
  );
}
