export function countCsvRows(text: string): number {
  let rows = 0;
  let quoted = false;
  let started = false;
  for (const character of text) {
    if (character === '"') quoted = !quoted;
    if (character === "\n" && !quoted) {
      if (started) rows += 1;
      started = false;
    } else if (character !== "\r") {
      started = true;
    }
  }
  return Math.max(0, rows + (started ? 1 : 0) - 1);
}
// Counts the data rows of a CSV text, the header left out and a line break inside quotes kept in its cell.
