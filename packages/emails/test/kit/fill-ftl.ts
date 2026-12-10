const MSG_CALL = /\$\{msg\("([^"]+)"((?:, [\w.]+)*)\)\}/g;
const HTML_ESCAPES: Readonly<Record<string, string>> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

export type FtlValues = Readonly<Record<string, string>>;

export function parseBundle(bundle: string): Map<string, string> {
  const entries = bundle
    .split("\n")
    .filter((line) => line !== "" && !line.startsWith("#"))
    .map((line): [string, string] => {
      const at = line.indexOf("=");
      const value = line.slice(at + 1).replace(/\\u([0-9a-f]{4})/g, (_match, hex: string) => String.fromCharCode(parseInt(hex, 16)));
      return [line.slice(0, at), value.replaceAll("\\\\", "\\")];
    });
  return new Map(entries);
}

function formatMessage(pattern: string, args: readonly string[]): string {
  return pattern.replace(/\{(\d+)\}/g, (_match, index: string) => args[Number(index)] ?? "").replaceAll("''", "'");
}

export function fillFtl(template: string, bundle: Map<string, string>, values: FtlValues, html: boolean): string {
  const escape = (text: string): string => (html ? text.replace(/[&<>"']/g, (character) => HTML_ESCAPES[character] ?? character) : text);
  const lines = template.split("\n").filter((line) => !/^<#(ftl|assign)\b/.test(line) && !/^<#--.*-->$/.test(line));
  const body = lines.join("\n").replace(/\n$/, "");
  return body
    .replace(MSG_CALL, (_match, key: string, list: string) => {
      const args = list === "" ? [] : list.slice(2).split(", ").map((name) => values[name] ?? "");
      return escape(formatMessage(bundle.get(key) ?? `missing:${key}`, args));
    })
    .replaceAll("${link}", escape(values.link ?? ""));
}
// Fills a generated FTL template the way Keycloak does, from the bundle and given values, so a test can compare it with React's render.
