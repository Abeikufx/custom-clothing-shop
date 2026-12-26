/**
 * Shared-secret guard for server-only admin endpoints.
 * Missing configuration must deny access, never silently grant it.
 * Prefer Supabase role checks for user-facing admin operations.
 */
export function isAdminRequest(req: Request): boolean {
  const configuredToken = process.env.ADMIN_API_TOKEN?.trim();
  if (!configuredToken) return false;

  const authHeader = req.headers.get("authorization") || "";
  const bearerToken = authHeader.startsWith("Bearer ")
    ? authHeader.slice("Bearer ".length).trim()
    : "";
  const headerToken = (req.headers.get("x-admin-token") || "").trim();

  return bearerToken === configuredToken || headerToken === configuredToken;
}
