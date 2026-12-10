const PROFILES = {
  js: { line: ["//"], block: [["/*", "*/"]], quotes: ["`", '"', "'"], regex: true },
  kotlin: { line: ["//"], block: [["/*", "*/"]], quotes: ['"""', '"', "'"] },
  python: { line: ["#"], block: [], quotes: ['"""', "'''", '"', "'"] },
  hash: { line: ["#"], block: [], quotes: ['"""', "'''", '"', "'"], spaced: true },
  css: { line: [], block: [["/*", "*/"]], quotes: ['"', "'"] },
  sql: { line: ["--"], block: [["/*", "*/"]], quotes: ["'", '"'] },
  html: { line: [], block: [["<!--", "-->"]], quotes: [] },
};

const BEFORE_REGEX = /(^|[(,=:[!&|?{};+\-*%~^]|=>|\b(return|typeof|case|in|of|delete|void|throw|new|yield|await|do|else))\s*$/;

function blank(text) {
  return text.replace(/[^\n]/g, " ");
}

function quoteEnd(text, start, quote) {
  let index = start + quote.length;
  while (index < text.length) {
    if (text[index] === "\\") index += 2;
    else if (text.startsWith(quote, index)) return index + quote.length;
    else if (quote.length === 1 && text[index] === "\n") return index;
    else index += 1;
  }
  return text.length;
}

function expressionEnd(text, start) {
  let depth = 1;
  let index = start;
  while (index < text.length && depth > 0) {
    const ch = text[index];
    if (ch === "`") index = templateEnd(text, index);
    else if (ch === '"' || ch === "'") index = quoteEnd(text, index, ch);
    else {
      if (ch === "{") depth += 1;
      if (ch === "}") depth -= 1;
      index += 1;
    }
  }
  return index;
}

function templateEnd(text, start) {
  let index = start + 1;
  while (index < text.length) {
    if (text[index] === "\\") index += 2;
    else if (text[index] === "`") return index + 1;
    else if (text.startsWith("${", index)) index = expressionEnd(text, index + 2);
    else index += 1;
  }
  return text.length;
}

function regexEnd(text, start) {
  let index = start + 1;
  let inClass = false;
  while (index < text.length && text[index] !== "\n") {
    const ch = text[index];
    if (ch === "\\") index += 1;
    else if (ch === "[") inClass = true;
    else if (ch === "]") inClass = false;
    else if (ch === "/" && !inClass) return index + 1 + /^[a-z]*/.exec(text.slice(index + 1, index + 9))[0].length;
    index += 1;
  }
  return -1;
}

function push(state, raw, shown) {
  state.masked.push(shown);
  state.tail = (state.tail + shown).slice(-16);
  state.line += raw.split("\n").length - 1;
  state.index += raw.length;
}

function takeComment(state, end) {
  const raw = state.text.slice(state.index, end);
  state.comments.push({ line: state.line, endLine: state.line + raw.split("\n").length - 1, text: raw });
  push(state, raw, blank(raw));
}

function takeString(state, end, quote) {
  const raw = state.text.slice(state.index, end);
  const closed = raw.length >= quote.length * 2 && raw.endsWith(quote);
  const inner = raw.slice(quote.length, closed ? raw.length - quote.length : raw.length);
  state.strings.push({ line: state.line, endLine: state.line + raw.split("\n").length - 1, text: inner });
  push(state, raw, quote + blank(inner) + (closed ? quote : ""));
}

function startsLineComment(state) {
  const { text, profile, index } = state;
  if (!profile.line.some((token) => text.startsWith(token, index))) return false;
  if (!profile.spaced || index === 0) return true;
  return /\s/.test(text[index - 1]);
}

function step(state) {
  const { text, profile, index } = state;
  const block = profile.block.find(([open]) => text.startsWith(open, index));
  if (block) {
    const close = text.indexOf(block[1], index + block[0].length);
    return takeComment(state, close < 0 ? text.length : close + block[1].length);
  }
  if (startsLineComment(state)) {
    const newline = text.indexOf("\n", index);
    return takeComment(state, newline < 0 ? text.length : newline);
  }
  const quote = profile.quotes.find((token) => text.startsWith(token, index));
  if (quote) return takeString(state, quote === "`" ? templateEnd(text, index) : quoteEnd(text, index, quote), quote);
  if (profile.regex && text[index] === "/" && BEFORE_REGEX.test(state.tail)) {
    const end = regexEnd(text, index);
    if (end > 0) return push(state, text.slice(index, end), blank(text.slice(index, end)));
  }
  return push(state, text[index], text[index]);
}

export function scan(text, family) {
  const state = { text, profile: PROFILES[family], index: 0, line: 1, tail: "", masked: [], comments: [], strings: [] };
  while (state.index < text.length) step(state);
  return { comments: state.comments, strings: state.strings, masked: state.masked.join("") };
}

export function depthByLine(maskedLines) {
  const depths = [];
  let depth = 0;
  for (const line of maskedLines) {
    depths.push(depth);
    for (const ch of line) {
      if ("([{".includes(ch)) depth += 1;
      if (")]}".includes(ch)) depth -= 1;
    }
  }
  return depths;
}
// Finds the comments and strings in a source file and returns the code with both blanked out.
