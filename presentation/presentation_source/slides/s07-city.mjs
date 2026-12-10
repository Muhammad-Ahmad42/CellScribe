import { fade, pulse, story, wipe } from "../lib/story.mjs";
import { NOTES } from "./notes.mjs";

export default {
  layout: "STORY",
  build(slide) {
    const s = story(slide, { art: "scene-7", title: "KPI-GAN's home inside CellScribe", alt: "CellScribe's planned services as buildings, with the KPI-GAN machine in the workers' factory", cite: "Stack: CellScribe System Architecture and ADR 0006 · golden set: test plan decision T9" });
    return [
      { auto: true, fx: [fade(s.front), fade(s.back, true)] },
      { fx: [fade(s.factory), pulse(s.factory)] },
      { fx: [wipe(s.deliver)] },
      { fx: [fade(s.stamps)] },
    ];
  },
  notes: NOTES[6],
};
// Slide 7: the system architecture as a small city, and where KPI-GAN's synthetic data goes.
