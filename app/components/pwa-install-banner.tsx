"use client";

import { useEffect, useState } from "react";

type InstallPrompt = Event & { prompt: () => Promise<void> };

export function PwaInstallBanner() {
  const [promptEvent, setPromptEvent] = useState<InstallPrompt | null>(null);
  const [hidden, setHidden] = useState(true);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      void navigator.serviceWorker.register("/sw.js");
    }
    if (window.localStorage.getItem("mars-install-dismissed") === "1") return;
    function onPrompt(event: Event) {
      event.preventDefault();
      setPromptEvent(event as InstallPrompt);
      setHidden(false);
    }
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  if (hidden || !promptEvent) return null;

  return (
    <div className="fixed bottom-20 left-3 z-40 max-w-xs rounded-2xl bg-white p-3 text-sm text-[#06243d] shadow-lg sm:bottom-6">
      <p className="font-medium">Install MARS & CO.</p>
      <p className="mt-1 text-xs text-[#2f5270]">Add the shop to your home screen for faster Ghana checkout.</p>
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          className="rounded-full bg-[#0d5ea8] px-3 py-1.5 text-xs text-white"
          onClick={() => {
            void promptEvent.prompt();
            setHidden(true);
          }}
        >
          Install App
        </button>
        <button
          type="button"
          className="text-xs underline"
          onClick={() => {
            window.localStorage.setItem("mars-install-dismissed", "1");
            setHidden(true);
          }}
        >
          Not now
        </button>
      </div>
    </div>
  );
}
