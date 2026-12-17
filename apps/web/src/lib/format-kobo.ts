import { KOBO_PER_NAIRA } from './format-kobo.constants'

// A price in kobo, as naira: 450000 → ₦4,500, and 450050 → ₦4,500.50.
export function formatKobo(kobo: number): string {
  const fractionDigits = kobo % KOBO_PER_NAIRA === 0 ? 0 : 2

  return `₦${(kobo / KOBO_PER_NAIRA).toLocaleString('en-US', {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  })}`
}
