const MOST_CELLS = 5000;

export function cleanExclude(ids: readonly number[]): number[] {
  const kept = ids.filter((id) => Number.isSafeInteger(id) && id > 0);
  return [...new Set(kept)].slice(0, MOST_CELLS);
}
// The cells E4 hands to E2 to leave out, read from the address: positive, distinct IDs only, at most 5,000 (security N3).
