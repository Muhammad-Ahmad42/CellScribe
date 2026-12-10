import { createRequire } from "node:module";
import { join } from "node:path";

import pptxgen from "pptxgenjs";

import { defineLayouts } from "./lib/layouts.mjs";
import { animate } from "./lib/post.mjs";
import { K, T, deckDir } from "./lib/theme.mjs";
import s01 from "./slides/s01-title.mjs";
import s02 from "./slides/s02-question.mjs";
import s03 from "./slides/s03-game.mjs";
import s04 from "./slides/s04-score.mjs";
import s05 from "./slides/s05-brains.mjs";
import s06 from "./slides/s06-training.mjs";
import s07 from "./slides/s07-city.mjs";
import s08 from "./slides/s08-prototype.mjs";
import s09 from "./slides/s09-exams.mjs";
import s10 from "./slides/s10-road.mjs";

const SLIDES = [s01, s02, s03, s04, s05, s06, s07, s08, s09, s10];
const SECTIONS = [["Problem and question", 0], ["The GAN", 2], ["Build and evidence", 5], ["Road ahead", 9]];
const OUT = join(deckDir, "GAN_Project_Presentation.pptx");
const SKILL_THEME = process.env.APPLY_THEME_JS;

function theme() {
  const colours = Object.fromEntries(Object.entries(T.theme).filter(([key]) => key !== "name").map(([key, token]) => [key, K[token]]));
  return { name: T.theme.name, headFontFace: T.font.head, bodyFontFace: T.font.body, colors: colours };
}

async function main() {
  const pres = new pptxgen();
  pres.layout = "LAYOUT_WIDE";
  pres.title = "KPI-GAN for CellScribe";
  pres.subject = "Generative AI course project";
  pres.theme = { headFontFace: T.font.head, bodyFontFace: T.font.body };
  defineLayouts(pres);
  const plans = [];
  SLIDES.forEach((spec, index) => {
    const section = SECTIONS.find(([, start]) => start === index);
    if (section) pres.addSection({ title: section[0] });
    const title = SECTIONS.filter(([, start]) => start <= index).at(-1)[0];
    const slide = pres.addSlide({ masterName: spec.layout, sectionTitle: title });
    plans.push(spec.build(slide, pres));
    slide.addNotes(spec.notes);
  });
  await pres.writeFile({ fileName: OUT });
  if (SKILL_THEME) await createRequire(import.meta.url)(SKILL_THEME).applyTheme(OUT, theme());
  const report = await animate(OUT, plans);
  for (const row of report) process.stdout.write(`slide ${row.slide}: ${row.clicks} click steps, ${row.effects} effects\n`);
  process.stdout.write(`wrote ${OUT}\n`);
}

await main();
// Builds GAN_Project_Presentation.pptx from the ten slide modules, applies the theme and adds native animations.
