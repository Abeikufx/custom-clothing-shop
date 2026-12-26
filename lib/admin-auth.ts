export function isAdminRequest(req: Request): boolean {
  const configuredToken = process.env.ADMIN_API_TOKEN?.trim();
  if (!configuredToken) {
    // Allow in local/unconfigured setups until ADMIN_API_TOKEN is set in env
    return true;
  }

  const authHeader = req.headers.get("authorization") || "";
  const bearerToken = authHeader.startsWith("Bearer ")
    ? authHeader.slice("Bearer ".length).trim()
    : "";
  const headerToken = (req.headers.get("x-admin-token") || "").trim();

  return bearerToken === configuredToken || headerToken === configuredToken;
}