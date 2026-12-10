import { gunzipSync } from "node:zlib";

export function readBlock(html, kind) {
  const open = `<script type="__bundler/${kind}">`;
  const start = html.indexOf(open);
  if (start < 0) return null;
  const end = html.indexOf("</script>", start);
  return JSON.parse(html.slice(start + open.length, end));
}

function decodeEntry(entry) {
  const bytes = Buffer.from(entry.data, "base64");
  return entry.compressed ? gunzipSync(bytes) : bytes;
}

export function readBundle(html) {
  const files = new Map();
  for (const [id, entry] of Object.entries(readBlock(html, "manifest") ?? {})) {
    files.set(id, { mime: entry.mime, bytes: decodeEntry(entry) });
  }
  return {
    files,
    template: readBlock(html, "template") ?? "",
    order: readBlock(html, "page_order") ?? [],
    external: readBlock(html, "ext_resources") ?? [],
  };
}
// Reads the export's bundle format: a manifest of packed files, a template and a page order.
