const RAW_ERROR_PATTERN =
  /invalid input syntax|permission denied|auth session missing|jwt|postgres|pgrst|row-level security|violates|duplicate key|schema cache/i;

export function isMissingAuthSession(error: { message?: string } | null | undefined) {
  return Boolean(error?.message && /auth session missing/i.test(error.message));
}

export function toUserFacingError(
  error: { message?: string } | string | null | undefined,
  fallback: string
) {
  const message = typeof error === "string" ? error : error?.message;
  if (!message || RAW_ERROR_PATTERN.test(message)) return fallback;
  return message;
}

export function toDiscountErrorMessage(
  error: { message?: string } | null | undefined,
  signedIn: boolean
) {
  if (!signedIn || isMissingAuthSession(error)) {
    return "Sign in to apply a discount code.";
  }

  const message = error?.message ?? "";
  if (/permission denied/i.test(message)) {
    return "Sign in to apply a discount code.";
  }

  if (!message || RAW_ERROR_PATTERN.test(message)) {
    return "This discount code is not valid.";
  }

  return message;
}
