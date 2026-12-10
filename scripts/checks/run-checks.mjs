import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { TYPESCRIPT } from "./config.mjs";
import { describeFile } from "./lib/files.mjs";
import { checkComments, isDirective } from "./lib/rule-comments.mjs";
import { checkCopy } from "./lib/rule-copy.mjs";
import { checkSize } from "./lib/rule-size.mjs";
import { checkStyling } from "./lib/rule-styling.mjs";
import { checkTypes } from "./lib/rule-types.mjs";
import { scan } from "./lib/scan.mjs";

export const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

function readable(file, absolutePath) {
  const relevant = file.family || file.isDocument || file.isCopyJson;
  return !file.skip && relevant && existsSync(absolutePath) && statSync(absolutePath).isFile();
}

export function checkFile(absolutePath, root = projectRoot) {
  const file = describeFile(absolutePath, root);
  if (!readable(file, absolutePath)) return { file, problems: [], directives: [] };
  const text = readFileSync(absolutePath, "utf8");
  const scanned = file.family ? scan(text, file.family) : null;
  const problems = [];
  if (scanned) problems.push(...checkComments(file, text, scanned), ...checkSize(file, text, scanned));
  if (scanned && file.isUi && !file.isTokenFile && !file.isTest) problems.push(...checkStyling(file, scanned));
  if (scanned && TYPESCRIPT.includes(file.ext)) problems.push(...checkTypes(scanned));
  problems.push(...checkCopy(file, text, scanned));
  const directives = scanned ? scanned.comments.filter(isDirective).map((comment) => ({ line: comment.line, text: comment.text.trim() })) : [];
  return { file, problems: problems.sort((a, b) => a.line - b.line), directives };
}

export function formatProblems(result) {
  return result.problems.map((problem) => `${result.file.path}:${problem.line}  [${problem.rule}]  ${problem.message}`);
}

function listAll(root) {
  const output = execFileSync("git", ["ls-files", "-co", "--exclude-standard"], { cwd: root, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  return output.split("\n").filter(Boolean).map((path) => join(root, path));
}

function main(args) {
  const names = args.filter((arg) => !arg.startsWith("--"));
  const paths = args.includes("--all") ? listAll(projectRoot) : names.map((name) => resolve(name));
  const results = paths.map((path) => checkFile(path));
  const lines = results.flatMap(formatProblems);
  if (args.includes("--directives")) {
    for (const result of results) {
      for (const directive of result.directives) lines.push(`${result.file.path}:${directive.line}  [directive]  ${directive.text}`);
    }
  }
  const problems = results.reduce((total, result) => total + result.problems.length, 0);
  process.stdout.write(`${lines.join("\n")}${lines.length ? "\n" : ""}${paths.length} files checked, ${problems} problems\n`);
  process.exitCode = problems ? 1 : 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main(process.argv.slice(2));
// Runs the code-rule checks (6.1, 6.2, 6.5, 6.6, 6.10) on the given files, or on the whole repository with --all.
