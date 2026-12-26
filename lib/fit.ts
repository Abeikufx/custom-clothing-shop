export type FitPreference = "Slim" | "Regular" | "Oversized";

export function predictSize(heightCm: number, weightKg: number, fit: FitPreference) {
  const bmi = weightKg / ((heightCm / 100) ** 2 || 1);
  let size = "M";
  if (bmi < 19 || heightCm < 165) size = "S";
  else if (bmi < 22) size = "M";
  else if (bmi < 25.5) size = "L";
  else if (bmi < 29) size = "XL";
  else size = "2XL";

  const order = ["S", "M", "L", "XL", "2XL"];
  const index = order.indexOf(size);
  if (fit === "Slim") return order[Math.max(0, index - 1)];
  if (fit === "Oversized") return order[Math.min(order.length - 1, index + 1)];
  return size;
}
