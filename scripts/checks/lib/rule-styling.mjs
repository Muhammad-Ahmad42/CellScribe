import { ALLOWED_LITERALS } from "../config.mjs";

const RULE = "6.5";
const HEX = /#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b/;
const COLOUR_FUNCTION = /\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(\s*[\d.]/;
const PIXELS = /(?<![A-Za-z0-9.-])-?\d*\.?\d+px\b/g;
const DURATION = /(?<![A-Za-z0-9.-])\d*\.?\d+m?s\b/;
const PHYSICAL_PROPERTY = /^(?:(?:margin|padding|border|inset|scroll-margin|scroll-padding)-)?(?:left|right)(?:-|$)|^border-(?:top|bottom)-(?:left|right)-radius$/;
const PHYSICAL_VALUE = /^(?:text-align|float|clear)$/;
const PHYSICAL_CLASS = /(?:^|\s)(?:[\w-]+:)*-?(?:[mp][lr]-|(?:left|right)-|text-(?:left|right)\b|float-(?:left|right)\b|clear-(?:left|right)\b|rounded-[tb]?[lr]\b|border-[lr]\b|scroll-[mp][lr]-)/;
const IMPORTANT_CLASS = /(?:^|\s)(?:[\w-]+:)*(?:![a-z][\w-]*-[\w./%[\]()-]+|[a-z][\w-]*-[\w./%[\]()-]+!)(?=\s|$)/;
const MISPLACED_CSS = "Style with Tailwind utilities; plain CSS belongs only in src/styles/ (ADR 0008).";

function lineAt(text, index) {
  return text.slice(0, index).split("\n").length;
}

function literalsIn(value) {
  const found = [];
  if (HEX.test(value) || COLOUR_FUNCTION.test(value)) found.push("a hard-coded colour");
  const pixels = (value.match(PIXELS) ?? []).filter((literal) => !ALLOWED_LITERALS.includes(literal));
  if (pixels.length) found.push(`the pixel size ${pixels[0]}`);
  if (DURATION.test(value)) found.push("a hard-coded duration");
  return found;
}

function cssProblems(masked) {
  const problems = [];
  for (const match of masked.matchAll(/([a-z-]+)\s*:\s*([^;{}]+)[;}]/g)) {
    const line = lineAt(masked, match.index);
    const [, property, value] = match;
    for (const found of literalsIn(value)) problems.push({ line, rule: RULE, message: `Use a token instead of ${found} in "${property}".` });
    if (value.includes("!important")) problems.push({ line, rule: RULE, message: `Remove !important from "${property}".` });
    const physical = PHYSICAL_PROPERTY.test(property) || (PHYSICAL_VALUE.test(property) && /\b(left|right)\b/.test(value));
    if (physical) problems.push({ line, rule: RULE, message: `Use a logical property or value in place of "${property}: ${value.trim()}".` });
  }
  return problems;
}

function classProblems(text, line) {
  const problems = literalsIn(text).map((found) => ({ line, rule: RULE, message: `Use a token instead of ${found} in this string.` }));
  if (PHYSICAL_CLASS.test(text)) {
    problems.push({ line, rule: RULE, message: "Use a logical utility class (ms-, me-, ps-, pe-, start-, end-, text-start)." });
  }
  if (IMPORTANT_CLASS.test(text)) problems.push({ line, rule: RULE, message: "Remove the Tailwind important modifier (ADR 0008)." });
  return problems;
}

function scriptProblems(file, scanned) {
  const styles = file.inlineStyleAllowed ? [] : [...scanned.masked.matchAll(/\bstyle\s*=\s*\{/g)];
  const inline = styles.map((match) => ({
    line: lineAt(scanned.masked, match.index),
    rule: RULE,
    message: "Remove the inline style; use Tailwind utilities with tokens (ADR 0008).",
  }));
  return [...inline, ...scanned.strings.flatMap((string) => classProblems(string.text, string.line))];
}

export function checkStyling(file, scanned) {
  if (file.family === "js") return scriptProblems(file, scanned);
  if (file.family !== "css") return [];
  const misplaced = file.isStyleFile ? [] : [{ line: 1, rule: RULE, message: MISPLACED_CSS }];
  return [...misplaced, ...cssProblems(scanned.masked)];
}
// Rule 6.5: Tailwind utilities with tokens only; CSS only in src/styles/; no literals, inline styles, important or physical sides.
