import { BOT, HEAD, discBot, discHead, genBot, genHead } from "./bots.mjs";
import { equation } from "./equation.mjs";
import { cover } from "./s1-cover.mjs";
import { problem } from "./s2-problem.mjs";
import { game } from "./s3-game.mjs";
import { scoreboard } from "./s4-score.mjs";
import { brains } from "./s5-brains.mjs";
import { training } from "./s6-track.mjs";
import { city } from "./s7-city.mjs";
import { prototype } from "./s8-laptop.mjs";
import { exams } from "./s9-exams.mjs";
import { roadAhead } from "./s10-road.mjs";

function single(id, size, svg) {
  return { id, w: size.w, h: size.h, layers: [{ id: "all", svg }] };
}

export const ART = [
  single("gen-bot", BOT, genBot()),
  single("disc-bot", BOT, discBot()),
  single("gen-head", HEAD, genHead()),
  single("disc-head", HEAD, discHead()),
  cover,
  problem,
  game,
  scoreboard,
  brains,
  training,
  city,
  prototype,
  exams,
  roadAhead,
];

export const HTML_ART = [equation];
// The list of illustrations the renderer turns into PNG layers.
