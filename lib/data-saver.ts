const KEY = "mars-data-saver";
const EVENT = "mars-data-saver-change";

export function readDataSaver() {
  try {
    return window.localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

export function saveDataSaver(enabled: boolean) {
  window.localStorage.setItem(KEY, enabled ? "1" : "0");
  document.documentElement.dataset.dataSaver = enabled ? "on" : "off";
  window.dispatchEvent(new Event(EVENT));
}

export function subscribeDataSaver(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}
