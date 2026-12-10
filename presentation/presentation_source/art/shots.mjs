import { readFileSync } from "node:fs";
import { join } from "node:path";

import { C } from "../lib/theme.mjs";
import { deckDir } from "../lib/theme.mjs";

const SOURCE = join(deckDir, "..", "reference", "screenshots");

export const SHOTS = [
  { id: "d4-focus", file: "d4-issue-analysis--daylight.png", crop: [240, 60, 1200, 740] },
  { id: "a1", file: "a1-sign-in--daylight.png", crop: [0, 0, 1440, 900] },
  { id: "d1", file: "d1-home--daylight.png", crop: [0, 0, 1440, 900] },
  { id: "e6", file: "e6-analysis-results--daylight.png", crop: [0, 0, 1440, 900] },
  { id: "d4", file: "d4-issue-analysis--daylight.png", crop: [0, 0, 1440, 900] },
  { id: "e7", file: "e7-approvals--daylight.png", crop: [0, 0, 1440, 900] },
  { id: "f5", file: "f5-reply-review--daylight.png", crop: [0, 0, 1440, 900] },
];

export function shotHtml(shot) {
  const data = readFileSync(join(SOURCE, shot.file)).toString("base64");
  const [x, y, w, h] = shot.crop;
  const image = `<img src="data:image/png;base64,${data}" style="display:block;margin-inline-start:-${x}px;margin-block-start:-${y}px">`;
  return { w, h, html: `<html><body style="margin:0;overflow:hidden;width:${w}px;height:${h}px;background:${C.white}">${image}</body></html>` };
}
// Crops of the designed CellScribe screens (Daylight theme), taken from the read-only reference screenshots.
