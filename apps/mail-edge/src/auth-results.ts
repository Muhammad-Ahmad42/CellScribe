const decoder = new TextDecoder("latin1");

function headerBlock(raw: Uint8Array): string {
  const text = decoder.decode(raw.subarray(0, 65_536));
  const end = text.search(/\r?\n\r?\n/);
  return end === -1 ? text : text.slice(0, end);
}

function unfold(block: string): string[] {
  return block.replace(/\r?\n[ \t]+/g, " ").split(/\r?\n/);
}

function withoutComments(value: string): string {
  return value.replace(/^(\s*\([^()]*\))+\s*/, "");
}

export function platformAuthResults(raw: Uint8Array, authservId: string): string {
  const wanted = authservId.toLowerCase();
  for (const line of unfold(headerBlock(raw))) {
    const match = /^(authentication-results|arc-authentication-results)\s*:\s*(.*)$/i.exec(line);
    if (!match) continue;
    const value = (match[2] ?? "").replace(/^i=\d+\s*;\s*/i, "").trim();
    const id = withoutComments(value).split(";")[0]?.trim().split(/\s+/)[0]?.toLowerCase();
    return id === wanted ? value : "";
  }
  return "";
}
// Reads only the topmost results field, and only when it carries the platform's own authserv-id.
