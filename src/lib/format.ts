/** Format ounces without trailing zeros, e.g. 4.50 → "4.5". */
export function formatOz(value: number): string {
  return String(Number(value.toFixed(2)))
}
