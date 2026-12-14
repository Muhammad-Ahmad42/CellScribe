export type Sampling = {
  interval_s: number;
  reason: "moving" | "still" | "battery";
};

export const LOW_BATTERY_PCT = 20;

export function samplingFor(phone: {
  battery_pct: number;
  battery_saver: boolean;
  moving: boolean;
}): Sampling {
  const low = phone.battery_pct <= LOW_BATTERY_PCT || phone.battery_saver;
  if (low) return { interval_s: phone.moving ? 5 : 15, reason: "battery" };
  return phone.moving
    ? { interval_s: 1, reason: "moving" }
    : { interval_s: 5, reason: "still" };
}
// Battery-aware sampling (K4-Q1, proposed): 1 s moving, 5 s still, and 5 or 15 s at 20 % battery or with battery saver on.
