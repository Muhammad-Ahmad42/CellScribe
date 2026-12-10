import { progressSection, readInput } from "./lib/hook-io.mjs";

function openDecisions() {
  const rows = progressSection("Open decisions").split("\n").filter((line) => /^\|\s*[A-Z]\d/.test(line));
  return rows.map((row) => {
    const cells = row.split("|").map((cell) => cell.trim());
    return `  ${cells[1]}: ${cells[2].split(/[.:;]/)[0].slice(0, 80)}`;
  });
}

await readInput();
const now = progressSection("Now").split("\n").filter((line) => line.startsWith("- ")).map((line) => line.replace(/\*\*/g, ""));
if (now.length) {
  const decisions = openDecisions();
  const lines = [
    "CellScribe progress, from docs/implementation/PROGRESS.md:",
    ...now,
    `Open decisions: ${decisions.length}`,
    ...decisions,
    'Rule: work only on the current step, then give the report and wait for "go".',
  ];
  process.stdout.write(`${lines.join("\n")}\n`);
}
// SessionStart hook: prints the current phase, step, next step and open decisions from the progress file.
