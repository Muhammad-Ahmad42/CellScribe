import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
export const progressPath = join(projectRoot, "docs/implementation/PROGRESS.md");

export async function readInput() {
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);
  const text = Buffer.concat(chunks).toString("utf8").trim();
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    return {};
  }
}

export function block(message) {
  process.stderr.write(`${message}\n`);
  process.exit(2);
}

export function note(message) {
  const output = { systemMessage: message, hookSpecificOutput: { hookEventName: "PostToolUse", additionalContext: message } };
  process.stdout.write(`${JSON.stringify(output)}\n`);
}

export function ask(reason) {
  const output = { hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "ask", permissionDecisionReason: reason } };
  process.stdout.write(`${JSON.stringify(output)}\n`);
  process.exit(0);
}

function touchedPath(sessionId) {
  const name = String(sessionId ?? "session").replace(/[^\w-]/g, "_");
  return join(tmpdir(), "cellscribe-claude", `${name}.touched`);
}

export function readTouched(sessionId) {
  const path = touchedPath(sessionId);
  if (!existsSync(path)) return [];
  return [...new Set(readFileSync(path, "utf8").split("\n").filter(Boolean))];
}

export function writeTouched(sessionId, files) {
  const path = touchedPath(sessionId);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, files.length ? `${[...new Set(files)].join("\n")}\n` : "");
}

export function progressSection(title) {
  if (!existsSync(progressPath)) return "";
  const text = readFileSync(progressPath, "utf8");
  const start = text.indexOf(`## ${title}`);
  if (start < 0) return "";
  const rest = text.slice(start + title.length + 3);
  const end = rest.search(/\n## /);
  return (end < 0 ? rest : rest.slice(0, end)).trim();
}
// Shared helpers for the hooks: read the hook input, block, ask or note, track touched files and read the progress file.
