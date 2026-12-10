const MESSAGE = /(\s(?:-m|--message)(?:=|\s+))("(?:[^"\\]|\\.)*"|'[^']*')/g;
const INTERPRETER = /\b(bash|sh|zsh|dash|python3?|node|perl|ruby)\b[^|;&]*<</;
const WRAPPERS = ["env", "command", "builtin", "nohup", "time", "nice", "exec", "stdbuf", "xargs", "timeout"];

export const SHELL_HEREDOC = /\b(bash|sh|zsh|dash)\b[^|;&]*<</;

export function stripText(command, keep = INTERPRETER) {
  const kept = [];
  let terminator = null;
  for (const line of command.split("\n")) {
    if (terminator) {
      if (line.trim() === terminator) terminator = null;
      continue;
    }
    kept.push(line);
    const heredoc = /<<-?\s*['"]?(\w+)['"]?/.exec(line);
    if (heredoc && !keep.test(line)) terminator = heredoc[1];
  }
  return kept.join("\n").replace(MESSAGE, "$1MESSAGE");
}

function closingParen(text, open) {
  let depth = 0;
  for (let index = open; index < text.length; index += 1) {
    if (text[index] === "(") depth += 1;
    if (text[index] === ")") depth -= 1;
    if (depth === 0) return index;
  }
  return text.length;
}

export function innerCommands(command) {
  const found = [];
  for (let index = command.indexOf("$("); index >= 0; index = command.indexOf("$(", index + 2)) {
    found.push(command.slice(index + 2, closingParen(command, index + 1)));
  }
  for (const match of command.matchAll(/`([^`]*)`/g)) found.push(match[1]);
  return found.flatMap((inner) => [inner, ...innerCommands(inner)]);
}

function separatorAt(command, index) {
  const two = command.slice(index, index + 2);
  if (two === "&&" || two === "||") return 2;
  const ch = command[index];
  if (ch === ";" || ch === "\n" || ch === "|") return 1;
  const redirect = command[index - 1] === ">" || command[index + 1] === ">";
  return ch === "&" && !redirect ? 1 : 0;
}

export function splitCommands(command) {
  const parts = [];
  let current = "";
  let quote = null;
  for (let index = 0; index < command.length; index += 1) {
    const ch = command[index];
    const length = quote ? 0 : separatorAt(command, index);
    if (length) {
      parts.push(current);
      current = "";
      index += length - 1;
      continue;
    }
    if (quote && ch === quote) quote = null;
    else if (!quote && (ch === "'" || ch === '"')) quote = ch;
    current += ch;
  }
  return [...parts, current].map((part) => part.trim()).filter(Boolean);
}

export function words(segment) {
  const found = [];
  let current = null;
  let quote = null;
  for (let index = 0; index < segment.length; index += 1) {
    const ch = segment[index];
    if (quote) {
      if (ch === quote) quote = null;
      else current += ch;
    } else if (ch === "'" || ch === '"') {
      quote = ch;
      current ??= "";
    } else if (/\s/.test(ch)) {
      if (current !== null) found.push(current);
      current = null;
    } else current = (current ?? "") + ch;
  }
  return current === null ? found : [...found, current];
}

export function unwrap(tokens) {
  const list = [...tokens];
  while (list.length) {
    if (/^\w+=/.test(list[0])) list.shift();
    else if (WRAPPERS.includes(list[0])) {
      list.shift();
      while (list.length && (list[0].startsWith("-") || /^\d+[smhd]?$/.test(list[0]))) list.shift();
    } else break;
  }
  return list;
}

export function redirectTargets(segment) {
  const plain = segment.replace(/"[^"]*"|'[^']*'/g, (quoted) => " ".repeat(quoted.length));
  return [...plain.matchAll(/(?:^|[^<>&\d=-])\d*>{1,2}\s*([^\s;&|<>]+)/g)].map((match) => match[1]).filter((target) => !target.startsWith("&"));
}
// Small shell reader for guard-bash: strips message text, splits a command line into commands and words.
