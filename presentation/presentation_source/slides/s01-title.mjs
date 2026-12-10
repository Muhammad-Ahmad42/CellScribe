import { K } from "../lib/theme.mjs";
import { fade, line, story, wipe } from "../lib/story.mjs";
import { NOTES } from "./notes.mjs";

export default {
  layout: "STORY_DARK",
  build(slide) {
    const s = story(slide, { art: "scene-1", alt: "Night city with the operator's locked vault, the Generator and Discriminator robots and synthetic sheets flying out" });
    line(slide, "KPI-GAN", { x: 0.6, y: 1.05, w: 6, h: 1.1, size: 66, bold: true, color: K.white, name: "t-main" });
    line(slide, "Teaching a GAN what a day in a 5G cell looks like", { x: 0.6, y: 2.2, w: 5.6, h: 0.9, size: 22, bold: true, color: K.mint, name: "t-sub" });
    line(slide, "so CellScribe can be built and tested without the operator's data", { x: 0.6, y: 3.12, w: 5.4, h: 0.7, size: 16, color: K.pearl, name: "t-why" });
    line(slide, "Generative AI course project · November 2026", { x: 0.6, y: 3.92, w: 5.6, h: 0.3, size: 12, color: K.mist });
    line(slide, "Presenters: names and student IDs to be added", { x: 0.6, y: 4.2, w: 5.6, h: 0.3, size: 12, color: K.mist });
    return [{ auto: true, fx: [fade(s.vault), fade(s.gen, true), fade(s.disc, true), wipe(s.fly, "up", true)] }];
  },
  notes: NOTES[0],
};
// Slide 1: the cover scene, with the title, the promise and the course line.
