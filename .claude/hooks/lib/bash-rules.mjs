import { resolve } from "node:path";

import { isBuildPath, locate, protectedReason } from "./paths.mjs";
import { innerCommands, redirectTargets, SHELL_HEREDOC, splitCommands, stripText, unwrap, words } from "./shell.mjs";

const PATTERNS = [
  [/(^|[\s'"=<>(/])\.env(\.[\w.-]+)?(?=$|[\s'"|;&<>)])/, "it names a .env file. Claude never reads or passes secrets: use env.example for variable names, or ask the user to run the command"],
  [/\b(curl|wget|iwr|irm|invoke-webrequest|invoke-restmethod)\b[^|;&\n]*\|\s*(sudo\s+)?((ba|z|da|k)?sh|python3?|node|perl|ruby|iex)\b/i, "it pipes a download into a shell or an interpreter"],
  [/\b(ba|z|da)?sh\s+(<\(|-c\s+["']?\$\()\s*(curl|wget)\b/, "it runs a downloaded script"],
  [/(^|[\s;&|(])(sudo|doas)\s/, "it uses sudo"],
  [/\b(npm|pnpm|yarn|bun)\b[^|;&\n]*\s(-g|--global)(\s|$)|\byarn\s+global\s+add\b/, "it installs a package globally. Ask the user first"],
  [/\b(pip3?|python3?\s+-m\s+pip)\s+install\b/, "it installs Python packages outside uv. Use uv inside apps/api, and ask before adding a dependency"],
  [/\b(uv\s+tool\s+install|pipx\s+install|cargo\s+install|go\s+install|gem\s+install|brew\s+(install|upgrade)|apt(-get)?\s+(install|remove|purge)|dnf\s+install|yum\s+install|pacman\s+-S|snap\s+install|choco\s+install|winget\s+install|scoop\s+install|corepack\s+enable)\b/, "it installs a tool on the machine. Ask the user first"],
  [/\bgit\s+(-\S+\s+)*push\b/, "git push is not allowed; the user pushes"],
  [/\bgit\s+(-\S+\s+)*(reset\s+[^|;&\n]*--hard|clean\s+[^|;&\n]*-\w*f|branch\s+[^|;&\n]*-D\b|filter-branch|[a-z-]+\s[^|;&\n]*--force(-with-lease)?\b|checkout\s+[^|;&\n]*\s-f\b)/, "it is a force or history-destroying git operation"],
  [/\bmkfs\b|\bdd\b[^|;&\n]*\bof=\/dev\/|>\s*\/dev\/(sd|nvme|disk)|:\(\)\s*\{|\b(shutdown|reboot|halt)\b/, "it can destroy data outside the project"],
];
const WRITERS = ["tee", "mv", "cp", "sed", "truncate", "touch", "chmod", "chown", "ln", "rsync", "install", "dd", "patch"];
const SHELLS = ["sh", "bash", "zsh", "dash"];

function deleteTargets(tokens) {
  const [name, ...rest] = tokens;
  const plain = rest.filter((token) => !token.startsWith("-"));
  if (["rm", "rmdir", "unlink", "shred"].includes(name)) return plain.map((target) => ({ target }));
  if (name === "git" && rest[0] === "rm") return plain.slice(1).map((target) => ({ target }));
  const deletes = name === "find" && (rest.includes("-delete") || /-exec(dir)?\s+rm\b/.test(rest.join(" ")));
  if (!deletes) return [];
  const roots = rest.slice(0, Math.max(rest.findIndex((token) => token.startsWith("-")), 0));
  return (roots.length ? roots : ["."]).map((target) => ({ target, selective: true }));
}

function deleteVerdict({ target, selective }, cwd) {
  if (/[$`]/.test(target)) return { level: "ask", reason: `the delete target "${target}" cannot be checked` };
  const place = locate(target.replace(/\/?\*+$/, "") || ".", cwd);
  if (place.zone === "outside") return { level: "block", reason: `it deletes "${target}", which is outside the repository` };
  if (place.zone === "scratch") return null;
  if (place.path === "" && !selective) return { level: "block", reason: "it would delete the whole project" };
  const reason = protectedReason(place.path);
  if (reason) return { level: "block", reason: `it deletes "${place.path}": ${reason}` };
  if (isBuildPath(place.path) || /(^|\/)\.gitkeep$/.test(place.path)) return null;
  const where = place.path || "the project folder";
  return { level: "ask", reason: `it deletes files in "${where}", which is not a build folder. Deleting project files needs the user's approval` };
}

function writeTargets(tokens, segment) {
  const [name, ...rest] = tokens;
  const plain = rest.filter((token) => !token.startsWith("-"));
  const redirects = redirectTargets(segment);
  if (["cp", "rsync", "install", "ln"].includes(name)) return [...redirects, ...plain.slice(-1)];
  if (name === "sed") return rest.some((token) => /^-\w*i|^--in-place/.test(token)) ? [...redirects, ...plain.slice(1)] : redirects;
  if (name === "dd") return [...redirects, ...rest.filter((token) => token.startsWith("of=")).map((token) => token.slice(3))];
  return WRITERS.includes(name) ? [...redirects, ...plain] : redirects;
}

function writeVerdict(target, cwd) {
  if (/[$`]/.test(target)) return null;
  const place = locate(target, cwd);
  if (place.zone === "outside") return { level: "block", reason: `it writes to "${target}", which is outside the repository` };
  const reason = place.zone === "repo" ? protectedReason(place.path) : null;
  return reason ? { level: "block", reason: `it writes to "${place.path}": ${reason}` } : null;
}

function segmentVerdicts(segment, tokens, cwd) {
  if (SHELLS.includes(tokens[0]) && tokens.includes("-c")) return verdictsFor(tokens[tokens.indexOf("-c") + 1] ?? "", cwd);
  if (tokens[0] === "eval") return verdictsFor(tokens.slice(1).join(" "), cwd);
  const deletes = deleteTargets(tokens).map((target) => deleteVerdict(target, cwd));
  const writes = writeTargets(tokens, segment).map((target) => writeVerdict(target, cwd));
  return [...deletes, ...writes];
}

function verdictsFor(command, cwd) {
  const text = stripText(command);
  const shell = stripText(command, SHELL_HEREDOC);
  const verdicts = PATTERNS.filter(([pattern]) => pattern.test(text)).map(([, reason]) => ({ level: "block", reason }));
  for (const piece of [shell, ...innerCommands(shell)]) {
    let directory = cwd;
    for (const segment of splitCommands(piece)) {
      const tokens = unwrap(words(segment));
      if (tokens[0] === "cd" && tokens[1]) directory = resolve(directory, tokens[1]);
      else if (tokens.length) verdicts.push(...segmentVerdicts(segment, tokens, directory));
    }
  }
  return verdicts.filter(Boolean);
}

export function evaluate(command, cwd) {
  const verdicts = verdictsFor(command, cwd);
  return verdicts.find((verdict) => verdict.level === "block") ?? verdicts.find((verdict) => verdict.level === "ask") ?? null;
}
// Decides whether a shell command is blocked, needs the user's approval, or may run.
