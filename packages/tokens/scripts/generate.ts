import { mkdirSync, writeFileSync } from "node:fs";

import { buildOutputs } from "../src/outputs.ts";
import { loadSource } from "../src/source.ts";

const target = new URL("../generated/", import.meta.url);

for (const [path, content] of Object.entries(buildOutputs(loadSource()))) {
  const file = new URL(path, target);
  mkdirSync(new URL(".", file), { recursive: true });
  writeFileSync(file, content);
}
// Writes the token package's outputs into generated/ from the one JSON source.
