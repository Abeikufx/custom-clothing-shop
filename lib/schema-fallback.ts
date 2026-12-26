export function isMissingRelationError(
  error: { message?: string; code?: string } | null | undefined
) {
  const message = error?.message ?? "";
  return (
    error?.code === "42P01" ||
    error?.code === "PGRST205" ||
    /could not find the table|relation .* does not exist|schema cache/i.test(
      message
    )
  );
}

export function isMissingColumnError(
  error: { message?: string; code?: string } | null | undefined
) {
  const message = error?.message ?? "";
  return (
    error?.code === "42703" ||
    error?.code === "PGRST204" ||
    /column .* does not exist|could not find the .* column/i.test(message)
  );
}

export function isMissingFunctionError(
  error: { message?: string; code?: string } | null | undefined
) {
  const message = error?.message ?? "";
  return (
    error?.code === "42883" ||
    error?.code === "PGRST202" ||
    /could not find the function|function .* does not exist/i.test(message)
  );
}
