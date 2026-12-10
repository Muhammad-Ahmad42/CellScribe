import { FORBIDDEN_WORDS } from "../config.mjs";

const RULE = "6.10";

function findIn(text, line) {
  const problems = [];
  for (const { pattern, label } of FORBIDDEN_WORDS) {
    const match = pattern.exec(text);
    if (match) problems.push({ line, rule: RULE, message: `Forbidden copy word "${match[0]}" (${label}).` });
  }
  return problems;
}

function jsxText(masked) {
  const found = [];
  masked.split("\n").forEach((line, index) => {
    for (const match of line.matchAll(/>([^<>{}=;()]*[A-Za-z][^<>{}=;()]*)</g)) found.push({ line: index + 1, text: match[1] });
  });
  return found;
}

export function checkCopy(file, text, scanned) {
  if (file.isDocument || file.isCopyJson) return text.split("\n").flatMap((line, index) => findIn(line, index + 1));
  if (!file.isProduct || !scanned) return [];
  const strings = scanned.strings.map((string) => ({ line: string.line, text: string.text }));
  return [...strings, ...jsxText(scanned.masked)].flatMap((piece) => findIn(piece.text, piece.line));
}
// Rule 6.10: forbidden words in documents, message files, and the strings and markup text of product code.
