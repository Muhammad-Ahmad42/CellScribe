import { fade, pulse, story, wipe } from "../lib/story.mjs";
import { NOTES } from "./notes.mjs";

export default {
  layout: "STORY",
  build(slide) {
    const s = story(slide, { art: "scene-3", title: "A forger and an inspector play a game", alt: "The Generator forges cell-days from noise; the Discriminator judges real or fake", cite: "Generative adversarial nets: Goodfellow et al., 2014 · conditional GAN: Mirza and Osindero, 2014" });
    return [
      { fx: [fade(s.noise)] },
      { fx: [fade(s.trav, false, 150), { n: s.trav, e: "move", dx: 0.15, dy: 0.06, after: true }, { n: s.trav, e: "out", dur: 200, after: true }, pulse(s.gen)] },
      { fx: [wipe(s.fake)] },
      { fx: [fade(s.real), pulse(s.disc)] },
      { fx: [fade(s.verdict)] },
      { fx: [wipe(s.fb, "right")] },
    ];
  },
  notes: NOTES[2],
};
// Slide 3: the adversarial game between the Generator and the Discriminator, revealed step by step.
