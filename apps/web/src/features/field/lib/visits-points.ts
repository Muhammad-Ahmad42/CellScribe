import type { TestPoint } from "../schemas/visits-schema";

const PLACES = 4;

export function placeOf({ lat, lon }: Pick<TestPoint, "lat" | "lon">): string {
  return `${lat.toFixed(PLACES)}, ${lon.toFixed(PLACES)}`;
}
// A test point's place as the sources write it (K13 §6): latitude and longitude in degrees, four places each.
