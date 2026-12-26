const EVENT = "mars-co-mini-cart";

export function openMiniCart() {
  window.dispatchEvent(new CustomEvent(EVENT, { detail: { open: true } }));
}

export function closeMiniCart() {
  window.dispatchEvent(new CustomEvent(EVENT, { detail: { open: false } }));
}

export function subscribeMiniCart(
  onChange: (open: boolean) => void
) {
  function handler(event: Event) {
    const detail = (event as CustomEvent<{ open: boolean }>).detail;
    onChange(Boolean(detail?.open));
  }
  window.addEventListener(EVENT, handler);
  return () => window.removeEventListener(EVENT, handler);
}
