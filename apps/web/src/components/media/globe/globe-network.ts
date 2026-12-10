const HUB_PLACES = [
  -0.1, 51.5, 2.35, 48.85, 8.7, 50.1, -3.7, 40.4, 37.6, 55.8, 29, 41, 31.2, 30,
  3.4, 6.5, 36.8, -1.3, 28, -26.2, 55.3, 25.2, 46.7, 24.7, 51.4, 35.7, 67, 24.9,
  74.3, 31.5, 77.2, 28.6, 72.9, 19, 76.9, 43.2, 103.8, 1.35, 106.8, -6.2, 114.2,
  22.3, 116.4, 39.9, 127, 37.5, 139.7, 35.7, 151.2, -33.9, 115.9, -31.9, -74,
  40.7, -87.6, 41.9, -118.2, 34, -99.1, 19.4, -74, 4.7, -46.6, -23.5, -58.4,
  -34.6, 82.9, 55,
];

const LINK_ENDS = [
  0, 26, 0, 2, 1, 3, 2, 4, 2, 5, 5, 6, 6, 10, 0, 7, 7, 31, 6, 8, 8, 9, 10, 16,
  10, 13, 13, 14, 14, 15, 15, 17, 17, 33, 4, 33, 16, 18, 18, 19, 18, 20, 20, 21,
  21, 22, 22, 23, 23, 28, 20, 24, 18, 25, 26, 27, 27, 28, 28, 29, 29, 30, 30,
  31, 31, 32, 26, 31, 12, 14, 11, 10, 4, 21,
];

function pairs(flat: readonly number[]): (readonly [number, number])[] {
  const out: (readonly [number, number])[] = [];
  for (let index = 0; index + 1 < flat.length; index += 2) {
    out.push([flat[index] ?? 0, flat[index + 1] ?? 0]);
  }
  return out;
}

export const HUBS = pairs(HUB_PLACES);
export const LINKS = pairs(LINK_ENDS);
// The globe's network: hub places as [longitude, latitude] and the links between them as pairs of hub numbers, both decorative only.
