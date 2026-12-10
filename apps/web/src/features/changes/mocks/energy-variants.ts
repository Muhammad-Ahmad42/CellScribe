export const ENERGY_VARIANT_NAMES = [
  "energyDailyOnly",
  "energyAtRisk",
  "energySent",
  "energyProposalExists",
  "energySendFails",
  "energySendRateLimited",
] as const;

export type EnergyVariant = (typeof ENERGY_VARIANT_NAMES)[number];

export const ENERGY_VARIANTS: readonly string[] = ENERGY_VARIANT_NAMES;
// D13's switcher variants (D13 §6, §8): daily data only, a KPI at risk, a proposal waiting, a 409, a failed and a rate-limited send.
