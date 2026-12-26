/**
 * Sanitizes inputs interpolated into Supabase PostgREST filter strings (such as `.or(...)`)
 * and strips SQL / filter metacharacters to prevent query operator injection.
 */
export function sanitizeDigits(input: string | null | undefined, maxLen = 15): string {
  return String(input || '').replace(/\D/g, '').slice(0, maxLen)
}

export function sanitizePostgrestValue(input: string | null | undefined, maxLen = 120): string {
  return String(input || '')
    .replace(/[.,()'"`;\\]/g, '')
    .trim()
    .slice(0, maxLen)
}
