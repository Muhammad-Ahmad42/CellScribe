export const sameAddress = (one: string, other: string): boolean =>
  one.trim().toLowerCase() === other.trim().toLowerCase();
// Whether two email addresses are the same, read without case, as the API's check does (A2 §6).
