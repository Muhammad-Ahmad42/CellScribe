export interface FrameLook {
  font: string;
  color: string;
  colorScheme: string;
}

const POLICY = [
  "default-src 'none'",
  "style-src-attr 'unsafe-inline'",
  "form-action 'none'",
  "base-uri 'none'",
].join("; ");

const ESCAPES: Readonly<Record<string, string>> = {
  "&": "&amp;",
  '"': "&quot;",
  "<": "&lt;",
  ">": "&gt;",
};

const BLOCK = /<(p|ul|ol|blockquote|pre|table|h[1-6])>/g;
const CELL = /<(th|td)>/g;

const attribute = (value: string) =>
  value.replace(/[&"<>]/g, (character) => ESCAPES[character] ?? "");

const spaced = (clean: string) =>
  clean
    .replace(BLOCK, '<$1 style="margin:0 0 0.85em">')
    .replace(CELL, '<$1 style="padding:0.25em 0.75em 0.25em 0">');

export function frameDocument(clean: string, look: FrameLook): string {
  const style = [
    "margin:0",
    "padding:0.85em 1em",
    `font:${look.font}`,
    `color:${look.color}`,
    "overflow-wrap:anywhere",
  ].join(";");
  return [
    '<!doctype html><html><head><meta charset="utf-8">',
    `<meta http-equiv="Content-Security-Policy" content="${POLICY}">`,
    `<meta name="color-scheme" content="${attribute(look.colorScheme)}">`,
    `</head><body style="${attribute(style)}">${spaced(clean)}</body></html>`,
  ].join("");
}
// The sandboxed frame's document: the sanitised body, whose tags carry no attribute, spaced as the page's text under its own policy.
