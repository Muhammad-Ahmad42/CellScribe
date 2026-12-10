export const passwordPolicy = { minLength: 12, maxLength: 128 } as const;

export const commonPasswords: readonly string[] = [
  "password1234",
  "123456789012",
  "qwertyuiop12",
  "letmein12345",
  "welcome12345",
];

export const goodPassword = "tower-signal-2027";
// The password rules of P45 for the mock (A2 §6, A5 §6): length bounds, a few common passwords and one that passes; never in a live build.
