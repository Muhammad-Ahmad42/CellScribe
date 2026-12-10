import { C, ROLE } from "../lib/theme.mjs";
import { at } from "./kit.mjs";
import { engineer } from "./people.mjs";
import { padlock, pile, vault } from "./props.mjs";
import { DEFS, H, W, blob, cloud, dots, lines, paper, pill, stamp, t } from "./scene.mjs";

function locked() {
  const hidden = at(220, 250, pile(ROLE.real, false), 0.7);
  const safe = at(60, 300, vault(), 0.86) + at(150, 376, padlock(), 1.05);
  return hidden + safe + t(190, 612, "operator KPI exports", 25, C.ink) + t(190, 640, "may not leave the operator", 19, C.sage, { weight: 600 });
}

function person() {
  return at(450, 330, engineer(true), 1.12) + t(565, 650, "RF and NOC engineers", 23, C.ink) + t(565, 676, "need CellScribe built on realistic data", 18, C.sage, { weight: 600 });
}

function question() {
  const words = lines(1015, 230, ["Can a GAN learn what", "a day in a 5G cell", "looks like?"], 38, C.ink, { weight: 900, gap: 46 });
  const hint = t(1015, 378, "well enough to stand in for the real data", 19, C.sage, { weight: 600 });
  return dots(700, 410, C.white) + cloud(745, 150, 540, 270) + words + hint;
}

function criteria() {
  return pill(860, 478, "RQ1 faithful?", C.tint, C.jade, 20) + pill(1040, 478, "RQ2 useful?", C.genSoft, C.genDark, 20) + pill(1210, 478, "RQ3 safe?", C.discSoft, C.discDark, 20);
}

function dataset() {
  const icon = at(770, 585, pile(ROLE.real, false), 0.42);
  const words = t(870, 610, "One daily 5G NR KPI workbook", 22, C.ink, { anchor: "start" }) + t(870, 640, "67 columns · 956 cells · 12,082 cell-days · 18.1% outages", 17, C.sage, { anchor: "start", weight: 600 });
  return icon + words + stamp(1215, 572, "REPORTED", C.sage, -6, 13);
}

export const problem = {
  id: "scene-2",
  w: W,
  h: H,
  defs: DEFS,
  layers: [
    { id: "bg", svg: paper(blob(200, 470, 230, 210, C.surface3), blob(1020, 300, 330, 230, C.genSoft, -8, 0.7), blob(560, 520, 170, 150, C.discSoft, 0, 0.6)) },
    { id: "vault", svg: locked() },
    { id: "person", svg: person() },
    { id: "question", svg: question() },
    { id: "criteria", svg: criteria() },
    { id: "data", svg: dataset() },
  ],
};
// Scene 2: the locked operator data, the engineers who need CellScribe, the research question and the dataset.
