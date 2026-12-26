export function safeInternalPath(value: string | null | undefined) {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return null;
  return value;
}

export function accountHref(nextPath: string, reason?: string) {
  const params = new URLSearchParams();
  const safePath = safeInternalPath(nextPath);
  if (safePath) params.set("next", safePath);
  if (reason) params.set("reason", reason);
  const query = params.toString();
  return query ? `/account?${query}` : "/account";
}
