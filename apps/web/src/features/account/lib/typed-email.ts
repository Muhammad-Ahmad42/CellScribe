let held: string | null = null;

export function holdTypedEmail(email: string) {
  held = email.trim() || null;
}

export const typedEmail = (): string | null => held;

export function dropTypedEmail() {
  held = null;
}
// The email typed on A1, carried to A4 in memory and never in the address (A1 §7, WCAG 3.3.7); dropped once A4 shows it.
