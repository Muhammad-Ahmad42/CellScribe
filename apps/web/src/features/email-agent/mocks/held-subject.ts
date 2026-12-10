const NUMBER = /\+?\d[\d\s-]{5,}\d/g;
const ADDRESS = /[^\s@]+@[^\s@]+\.[^\s@]+/g;

export function maskedSubject(subject: string): string {
  return subject
    .replace(ADDRESS, "[address]")
    .replace(NUMBER, "[phone number]");
}
// Mock only: the masked form of a held email's subject, the same wherever it shows (P66): numbers and addresses replaced.
