/**
 * Formats user input digits into the 014-056-112 pattern (3-3-3 grouped with hyphens).
 * Non-digit characters are stripped and up to 9 digits are kept.
 */
export function formatIdNumber(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 9);
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)}-${digits.slice(3)}`;
  return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
}

export function isCompleteIdNumber(value: string): boolean {
  return /^\d{3}-\d{3}-\d{3}$/.test(value.trim());
}
