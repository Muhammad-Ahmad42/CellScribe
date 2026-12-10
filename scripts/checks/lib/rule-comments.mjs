import { DIRECTIVES, LIMITS } from "../config.mjs";
import { depthByLine } from "./scan.mjs";

const RULE = "6.1";

export function isDirective(comment) {
  const text = comment.text.trim();
  return DIRECTIVES.some((pattern) => pattern.test(text));
}

function lastContentLine(lines) {
  let index = lines.length - 1;
  while (index >= 0 && lines[index].trim() === "") index -= 1;
  return index + 1;
}

function closingProblem(closing) {
  if (!closing) return "End the file with one short comment line that says what the file does.";
  const words = closing.text.replace(/^[\s/#*<!-]+|[\s*/>-]+$/g, "").split(/\s+/).filter(Boolean);
  if (words.length < LIMITS.closingCommentWords) return "The closing comment must say what the file does.";
  if (closing.text.trim().length > LIMITS.closingCommentLength) {
    return `Shorten the closing comment to ${LIMITS.closingCommentLength} characters or fewer.`;
  }
  return null;
}

function docstrings(scanned, maskedLines) {
  const depths = depthByLine(maskedLines);
  const problems = [];
  for (const string of scanned.strings) {
    const shown = maskedLines.slice(string.line - 1, string.endLine).join("").replace(/\s+/g, "");
    const alone = /^[rbuf]{0,2}("""|'''|"|')\1$/i.test(shown);
    if (alone && depths[string.line - 1] === 0) {
      problems.push({ line: string.line, rule: RULE, message: "Remove this docstring or bare string; the closing comment says what the file does." });
    }
  }
  return problems;
}

export function checkComments(file, text, scanned) {
  const maskedLines = scanned.masked.split("\n");
  const real = scanned.comments.filter((comment) => !isDirective(comment));
  const last = lastContentLine(text.split("\n"));
  const closing = real.find((comment) => comment.line === last && comment.endLine === last && maskedLines[last - 1].trim() === "");
  const problems = [];
  const message = closingProblem(closing);
  if (message) problems.push({ line: Math.max(last, 1), rule: RULE, message });
  for (const comment of real) {
    if (comment === closing) continue;
    problems.push({ line: comment.line, rule: RULE, message: "Remove this comment: only the closing line of a file may be a comment." });
  }
  if (file.family === "python") problems.push(...docstrings(scanned, maskedLines));
  return problems;
}
// Rule 6.1: a file ends with exactly one short comment line, and has no other comments or docstrings.
