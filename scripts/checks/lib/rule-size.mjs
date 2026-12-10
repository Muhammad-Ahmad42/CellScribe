import { COMPONENT_FILES, LIMITS, SIZE_EXEMPT_PATHS } from "../config.mjs";
import { depthByLine } from "./scan.mjs";

const RULE = "6.2";
const TYPE_PARAMS = String.raw`(?:<[^(]*>\s*)?`;
const JS_FUNCTION = new RegExp(String.raw`^(\s*)(?:export\s+)?(?:default\s+)?(?:async\s+)?function\s*\*?\s*([\w$]*)\s*${TYPE_PARAMS}\(`);
const JS_ASSIGNED = new RegExp(String.raw`^(\s*)(?:export\s+)?(?:const|let|var)\s+([\w$]+)\s*(?::[^=]+)?=\s*(?:async\s*)?${TYPE_PARAMS}(?:\(|[\w$]+\s*=>|function\b)`);
const JS_METHOD = new RegExp(String.raw`^(\s+)(?:(?:public|private|protected|static|async|override|get|set)\s+)*([\w$]+)\s*${TYPE_PARAMS}\([^)]*\)\s*(?::\s*[^{;]+)?\{\s*$`);
const NOT_METHODS = ["if", "for", "while", "switch", "catch", "function", "return", "else", "do", "try", "with"];
const PY_DEF = /^(\s*)(?:async\s+)?def\s+(\w+)\s*\(/;
const COMPONENT = /^(?:export\s+)?(?:default\s+)?(?:(?:async\s+)?function\s+([A-Z]\w*)\s*\(|const\s+([A-Z]\w*)\s*(?::[^=]+)?=\s*(?:memo\(|forwardRef\(|(?:async\s*)?\(|function\b))/;

function matchClose(masked, open) {
  const closer = { "(": ")", "{": "}", "[": "]" }[masked[open]];
  let depth = 0;
  for (let index = open; index < masked.length; index += 1) {
    if (masked[index] === masked[open]) depth += 1;
    else if (masked[index] === closer) depth -= 1;
    if (depth === 0) return index;
  }
  return masked.length - 1;
}

function bodyBrace(masked, from) {
  let position = from;
  while (position < masked.length) {
    const open = masked.indexOf("{", position);
    const between = open < 0 ? ";" : masked.slice(from, open);
    if (between.includes(";")) return -1;
    const before = between.trimEnd().slice(-1);
    if (before === "" || !":|<,&".includes(before)) return open;
    position = matchClose(masked, open) + 1;
  }
  return -1;
}

function paramsEnd(masked, from) {
  const open = masked.indexOf("(", from);
  return open < 0 ? -1 : matchClose(masked, open) + 1;
}

function arrowEnd(masked, from) {
  const arrow = from < 0 ? null : /^\s*(?::[^=;{]+)?=>\s*/.exec(masked.slice(from, from + 240));
  if (!arrow) return -1;
  const body = from + arrow[0].length;
  if (masked[body] === "{" || masked[body] === "(") return matchClose(masked, body);
  const newline = masked.indexOf("\n", body);
  return newline < 0 ? masked.length - 1 : newline - 1;
}

function jsEnd(masked, offset, text, assigned) {
  if (assigned && text.endsWith("=>")) return arrowEnd(masked, offset + text.lastIndexOf("=>"));
  if (assigned && text.endsWith("(")) return arrowEnd(masked, paramsEnd(masked, offset + text.length - 1));
  const after = paramsEnd(masked, offset + (text.endsWith("function") ? text.length : text.indexOf("(")));
  const open = after < 0 ? -1 : bodyBrace(masked, after);
  return open < 0 ? -1 : matchClose(masked, open);
}

function lineAt(masked, index) {
  return masked.slice(0, index + 1).split("\n").length;
}

function jsFunctions(masked) {
  const found = [];
  let offset = 0;
  for (const line of masked.split("\n")) {
    const declared = JS_FUNCTION.exec(line);
    const assigned = declared ? null : JS_ASSIGNED.exec(line);
    const method = declared || assigned ? null : JS_METHOD.exec(line);
    const match = declared ?? assigned ?? (method && !NOT_METHODS.includes(method[2]) ? method : null);
    const end = match ? jsEnd(masked, offset, match[0], Boolean(assigned)) : -1;
    if (end >= 0) found.push({ name: match[2] || "anonymous", startLine: lineAt(masked, offset), endLine: lineAt(masked, end) });
    offset += line.length + 1;
  }
  return found;
}

function pythonFunctions(maskedLines) {
  const depths = depthByLine(maskedLines);
  const found = [];
  maskedLines.forEach((line, index) => {
    const match = PY_DEF.exec(line);
    if (!match) return;
    let end = index;
    for (let next = index + 1; next < maskedLines.length; next += 1) {
      const empty = maskedLines[next].trim() === "";
      const inside = depths[next] > 0 || maskedLines[next].search(/\S/) > match[1].length;
      if (!empty && !inside) break;
      if (!empty) end = next;
    }
    found.push({ name: match[2], startLine: index + 1, endLine: end + 1 });
  });
  return found;
}

function componentProblems(masked) {
  const names = masked.split("\n").map((line) => COMPONENT.exec(line)).filter(Boolean).map((match) => match[1] ?? match[2]);
  if (names.length < 2) return [];
  return [{ line: 1, rule: RULE, message: `One component per file: this file defines ${names.join(", ")}.` }];
}

function functionsOf(file, masked) {
  if (file.family === "js") return jsFunctions(masked);
  return file.family === "python" ? pythonFunctions(masked.split("\n")) : [];
}

export function checkSize(file, text, scanned) {
  const count = text.replace(/\n$/, "").split("\n").length;
  const limit = file.isTest ? LIMITS.testFileLines : LIMITS.fileLines;
  const isComponentFile = COMPONENT_FILES.includes(file.ext);
  const problems = [];
  const exempt = SIZE_EXEMPT_PATHS.some((pattern) => pattern.test(file.path));
  if (count > limit && !exempt) problems.push({ line: limit + 1, rule: RULE, message: `The file is ${count} lines; the limit is ${limit}. Split it by responsibility.` });
  for (const fn of functionsOf(file, scanned.masked)) {
    const length = fn.endLine - fn.startLine + 1;
    const isComponent = isComponentFile && /^[A-Z]/.test(fn.name);
    if (length < LIMITS.functionLines || isComponent) continue;
    problems.push({ line: fn.startLine, rule: RULE, message: `Function "${fn.name}" is ${length} lines; keep functions under ${LIMITS.functionLines}.` });
  }
  if (isComponentFile && !file.isTest) problems.push(...componentProblems(scanned.masked));
  return problems;
}
// Rule 6.2: file length limits (the contract's root index exempt, P260), functions under 40 lines, one component per component file.
