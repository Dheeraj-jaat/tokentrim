const MICROS_PER_USD = 1_000_000;
const MICROS_PER_USD_BIG = 1_000_000n;

/**
 * Convert a USD rate (e.g. $0.15) to integer micro-dollars ($1 = 1,000,000 micros).
 */
export function usdToMicros(usd: number): number {
  if (!Number.isFinite(usd) || usd < 0) {
    throw new Error(`Invalid USD amount: ${usd}`);
  }
  return Math.round(usd * MICROS_PER_USD);
}

/**
 * Convert integer micro-dollars to USD number for display only.
 */
export function microsToUsd(micros: number): number {
  return micros / MICROS_PER_USD;
}

/**
 * Compute integer micro-dollar cost for `tokens` at `priceUsdPer1M` using BigInt
 * intermediate arithmetic to prevent floating-point drift on large volumes.
 */
export function computeTokenCostMicros(
  tokens: number,
  priceUsdPer1M: number
): number {
  if (tokens <= 0 || priceUsdPer1M <= 0) return 0;
  const tokensBig = BigInt(Math.round(tokens));
  const priceMicrosPer1MBig = BigInt(usdToMicros(priceUsdPer1M));
  // Round half-up to nearest micro-dollar
  const costMicrosBig =
    (tokensBig * priceMicrosPer1MBig + 500_000n) / MICROS_PER_USD_BIG;
  return Number(costMicrosBig);
}

/**
 * Multiply integer micro-dollars by a rational numerator/denominator with half-up rounding.
 */
export function scaleMicros(
  micros: number,
  numerator: number,
  denominator: number
): number {
  if (micros <= 0 || numerator <= 0) return 0;
  const num = BigInt(Math.round(numerator));
  const den = BigInt(Math.round(denominator));
  const val = (BigInt(Math.round(micros)) * num + den / 2n) / den;
  return Number(val);
}

export function formatUsd(usd: number, options?: { compact?: boolean }): string {
  if (options?.compact && Math.abs(usd) >= 1000) {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      notation: "compact",
      maximumFractionDigits: 1,
    }).format(usd);
  }
  const decimals = Math.abs(usd) > 0 && Math.abs(usd) < 10 ? 2 : Math.abs(usd) < 100 ? 2 : 0;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(usd);
}
