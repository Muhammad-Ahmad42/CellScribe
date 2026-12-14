const DIGITS = 64;
const WORD_DIGITS = 8;
const RADIX = 16;
const SEED = 2166136261;
const PRIME = 16777619;

function fold(state: number, text: string): number {
  let next = state;
  for (const char of text) {
    next = Math.imul(next ^ (char.codePointAt(0) ?? 0), PRIME) >>> 0;
  }
  return next;
}

export function mockContentHash(source: string): string {
  let digits = "";
  let state = SEED;
  for (let round = 0; digits.length < DIGITS; round += 1) {
    state = fold(state, `${round}:${source}`);
    digits += state.toString(RADIX).padStart(WORD_DIGITS, "0");
  }
  return `sha256:${digits.slice(0, DIGITS)}`;
}
// A stable mock content hash in the contract's form, "sha256:" and 64 hex digits, made from any text.
