import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const read = (name) => JSON.parse(readFileSync(join(HERE, "..", name), "utf8"))["*"];
const RECORDED = read("shell-masks.json");

function matches(pattern, file) {
  const source = pattern.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*");
  return new RegExp(`^${source}$`).test(file);
}

export function frameMasks(file, pageHeight) {
  return RECORDED.filter(({ files }) => matches(files, file)).flatMap(({ boxes, tolerance }) =>
    boxes.map((box) => ({ box: box.map((value) => (value === "page" ? pageHeight : value)), tolerance })),
  );
}
// The frame's recorded differences from shell-masks.json (the 2.3 avatar quirk, the rail and top bar's ground), for a full-screen capture.
