const VARIANTS = [
  "changeWaiting",
  "changeChecking",
  "changeFailed",
  "changeFailedNoRollback",
  "changeNotEnoughData",
  "changeRerun",
  "verificationWithField",
  "verificationAccepted",
  "verificationPartial",
  "changeNotFound",
  "verificationFails",
  "verificationAcceptConflict",
  "verificationAcceptFails",
  "verificationRerunRunning",
  "verificationRerunFails",
  "verificationRateLimited",
] as const;

export type VerificationVariant = (typeof VARIANTS)[number];

export const VERIFICATION_VARIANTS: readonly string[] = VARIANTS;

export function verificationVariant(
  chosen: string | null,
): VerificationVariant | null {
  return VARIANTS.find((name) => name === chosen) ?? null;
}
// D10's fixture variants for the scenario switcher (D10 §6, §8): each verdict state, field results, acceptance, partial, and each failure.
