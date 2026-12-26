export function hapticAddToBag() {
  try {
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      navigator.vibrate(15);
    }
  } catch {
    // Vibration is optional on unsupported devices.
  }
}
