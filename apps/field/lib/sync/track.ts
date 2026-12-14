export type Fix = {
  latitude: number;
  longitude: number;
  accuracy: number | null;
};

const EARTH_M = 6371000;
const ROUGH_M = 50;

let last: Fix | null = null;
let distance = 0;

const radians = (degrees: number) => (degrees * Math.PI) / 180;

export function metresBetween(from: Fix, to: Fix): number {
  const dLat = radians(to.latitude - from.latitude);
  const dLon = radians(to.longitude - from.longitude);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(radians(from.latitude)) *
      Math.cos(radians(to.latitude)) *
      Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_M * Math.asin(Math.min(1, Math.sqrt(a)));
}

export function addFixes(fixes: Fix[]): void {
  for (const fix of fixes) {
    if (fix.accuracy !== null && fix.accuracy > ROUGH_M) continue;
    if (last) distance += metresBetween(last, fix);
    last = fix;
  }
}

export const distanceTravelled = () => Math.round(distance);

export function resetTrack(): void {
  last = null;
  distance = 0;
}
// The session's track while location runs: the distance walked from fixes no rougher than 50 m, for K5's route progress.
