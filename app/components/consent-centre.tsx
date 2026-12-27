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
    <div
      data-consent-banner
      className="fixed inset-x-0 bottom-0 z-50 border-t border-white/10 bg-[#072a4a] px-3 py-2 text-white shadow-[0_-8px_24px_rgba(4,21,38,0.28)]"
    >
      <div className="mx-auto flex max-w-6xl items-center gap-2">
        <p className="min-w-0 flex-1 text-[11px] leading-4 text-white/90 sm:text-xs">
          <span className="sm:hidden">Cookies for checkout.</span>
          <span className="hidden sm:inline">
            Ghana Data Protection: necessary cookies run checkout; optional marketing stays off until you consent.
          </span>
        </p>
        <div className="flex shrink-0 items-center gap-1.5">
          <button type="button" onClick={() => persist({ newsletter: true, whatsapp: true, abandonedCart: true })} className="min-h-11 rounded-full bg-[#1aa6c9] px-2.5 py-2 text-[11px] sm:min-h-0 sm:px-3 sm:py-1.5 sm:text-xs">
            <span className="sm:hidden">Accept</span>
            <span className="hidden sm:inline">Accept all</span>
          </button>
          <button type="button" onClick={() => persist(EMPTY_CONSENT)} className="min-h-11 rounded-full border border-white/30 px-2.5 py-2 text-[11px] sm:min-h-0 sm:px-3 sm:py-1.5 sm:text-xs">
            <span className="sm:hidden">Necessary</span>
            <span className="hidden sm:inline">Necessary only</span>
          </button>
          <button type="button" onClick={() => setPrefs((value) => !value)} className="min-h-11 rounded-full px-2 py-2 text-[11px] underline sm:min-h-0 sm:py-1.5 sm:text-xs">
            <span className="sm:hidden">Prefs</span>
            <span className="hidden sm:inline">Preferences</span>
          </button>
        </div>
      </div>
      {prefs && (
        <div className="mx-auto mt-2 flex max-w-6xl flex-wrap gap-x-4 gap-y-1 text-[11px] sm:text-xs">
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
    </div>
  );
}
