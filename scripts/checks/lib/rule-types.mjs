const RULE = "6.6";
const ANY = /(?:[:<|&,(]\s*|\bas\s+|\bextends\s+|\bis\s+|=\s*)any\b(?![\w$.(:])/g;

export function checkTypes(scanned) {
  const problems = [];
  for (const match of scanned.masked.matchAll(ANY)) {
    const line = scanned.masked.slice(0, match.index).split("\n").length;
    problems.push({ line, rule: RULE, message: "Replace `any` with a real type or `unknown`." });
  }
  return problems;
}
// Rule 6.6: no `any` in TypeScript type positions.
