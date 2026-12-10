import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

import { progressPath, progressSection, projectRoot, readInput, readTouched } from "./lib/hook-io.mjs";

const KEEP = 20;
const HEADING = "## Snapshots";
const NOTE = "Written by the pre-compact hook; the newest is last. Keep this section at the end of the file.";

function uncommittedPaths() {
  const result = spawnSync("git", ["status", "--porcelain"], { cwd: projectRoot, encoding: "utf8", timeout: 1200 });
  return result.error || result.status !== 0 ? null : result.stdout.split("\n").filter(Boolean).length;
}

function snapshotLine(input) {
  const now = progressSection("Now").split("\n").filter((line) => /^- \*\*(Step|Next step)/.test(line));
  const stamp = new Date().toISOString().slice(0, 16).replace("T", " ");
  const parts = [`${stamp} UTC`, `${input.trigger ?? "manual"} compact`, ...now.map((line) => line.replace(/^- |\*\*/g, ""))];
  parts.push(`${readTouched(input.session_id).length} files edited since the last passing stop`);
  const changed = uncommittedPaths();
  if (changed !== null) parts.push(`${changed} uncommitted paths`);
  return `- ${parts.join(" · ")}`;
}

function appendSnapshot(line) {
  const text = readFileSync(progressPath, "utf8").trimEnd();
  const at = text.indexOf(HEADING);
  const body = at < 0 ? text : text.slice(0, at).trimEnd();
  const earlier = at < 0 ? [] : text.slice(at).split("\n").filter((entry) => entry.startsWith("- "));
  const entries = [...earlier, line].slice(-KEEP);
  writeFileSync(progressPath, `${body}\n\n${HEADING}\n\n${NOTE}\n\n${entries.join("\n")}\n`);
}

const input = await readInput();
if (existsSync(progressPath)) {
  appendSnapshot(snapshotLine(input));
  process.stdout.write("Keep in the summary: the current phase and step, the rule to stop and report after every step, the open decisions in docs/implementation/PROGRESS.md, and the files changed in the current step.\n");
}
// PreCompact hook: appends a one-line state snapshot to the progress file and tells the summary what to keep.
