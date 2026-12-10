import { readFileSync } from "node:fs";
import { join } from "node:path";

import { C, deckDir } from "../lib/theme.mjs";
import { circ, rr } from "./kit.mjs";
import { laptop } from "./props.mjs";
import { DEFS, H, W, blob, lines, paper, stamp, t } from "./scene.mjs";

const SHOTS = join(deckDir, "..", "reference", "screenshots");
const data = (file) => `data:image/png;base64,${readFileSync(join(SHOTS, file)).toString("base64")}`;
const FLOW = [["a1-sign-in", "1 Sign in"], ["d1-home", "2 Home"], ["e6-analysis-results", "3 Results"], ["d4-issue-analysis", "4 Issue"], ["e7-approvals", "5 Approvals"], ["f5-reply-review", "6 Reply"]];

function screen() {
  const view = `<svg x="78" y="178" width="584" height="354" viewBox="240 60 1200 728" preserveAspectRatio="xMidYMin slice"><image href="${data("d4-issue-analysis--daylight.png")}" width="1440" height="1734"/></svg>`;
  return `<g transform="translate(60 160)">${laptop(620, 390)}</g>` + view;
}

function pin(x, y, n) {
  return circ(x, y, 19, C.disc, `stroke="${C.white}" stroke-width="4" filter="url(#lift)"`) + t(x, y + 7, String(n), 20, C.white, { weight: 900 });
}

function sticky(x, y, w, words, fill, tilt, target, n) {
  const note = `<g transform="rotate(${tilt} ${x + w / 2} ${y + 45})" filter="url(#lift)">${rr(x, y, w, 92, 6, fill)}${rr(x + w / 2 - 26, y - 8, 52, 18, 3, "#FFFFFF", 'opacity="0.6"')}${lines(x + w / 2 + 14, y + 40, words, 19, C.ink, { weight: 800, gap: 24 })}</g>`;
  return note + pin(x + 22, y + 22, n) + pin(target[0], target[1], n);
}

function notes() {
  return [
    sticky(726, 128, 230, ["numbers computed", "by code"], "#FDE68A", -2, [96, 286], 1),
    sticky(740, 254, 220, ["note written", "by the AI"], "#FDE68A", 2, [528, 330], 2),
    sticky(726, 380, 220, ["5 of 5 figures", "checked"], "#BBF7D0", -2, [528, 368], 3),
    sticky(740, 506, 220, ["an engineer", "approves"], "#FDE68A", 2, [528, 474], 4),
  ];
}

function flow() {
  const items = FLOW.map(([file, label], i) => {
    const x = 1000 + (i % 2) * 168;
    const y = 190 + Math.floor(i / 2) * 136;
    const thumb = `<g filter="url(#lift)">${rr(x - 4, y - 4, 158, 102, 10, C.white)}<image href="${data(`${file}--daylight.png`)}" x="${x}" y="${y}" width="150" height="94" preserveAspectRatio="xMidYMin slice"/></g>`;
    return thumb + t(x + 75, y + 120, label, 16, C.ink, { weight: 800 });
  });
  return t(1160, 160, "THE DESIGNED FLOW", 16, C.jade, { weight: 900, spacing: 2 }) + items.join("");
}

export const prototype = {
  id: "scene-8",
  w: W,
  h: H,
  defs: DEFS,
  layers: [
    { id: "bg", svg: paper(blob(380, 420, 400, 280, C.surface3, 0, 0.8), blob(1160, 400, 190, 300, C.tint, 0, 0.7)) },
    { id: "laptop", svg: screen() },
    ...notes().map((svg, i) => ({ id: `note-${i}`, svg })),
    { id: "flow", svg: flow() },
    { id: "status", svg: stamp(1160, 640, "DESIGN PROTOTYPE", C.sage, -5, 14) + t(1160, 690, "not a running app yet", 16, C.sage, { weight: 700 }) },
  ],
};
// Scene 8: the designed CellScribe screens on a laptop with sticky-note annotations and the six-screen flow.
