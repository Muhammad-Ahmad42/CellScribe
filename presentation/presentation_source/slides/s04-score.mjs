import { art } from "../lib/deck.mjs";
import { fade, pulse, story } from "../lib/story.mjs";
import { NOTES } from "./notes.mjs";

export default {
  layout: "STORY",
  build(slide) {
    const s = story(slide, { art: "scene-4", title: "The score both players fight over", alt: "GAN objective symbols and a worked mini-batch", cite: "Objective and optimum −log 4: Goodfellow et al., 2014 · the numbers on the board are illustrative" });
    const eq = ["lhs", "t1", "plus", "t2"].map((layer) => art(slide, "equation", layer, 0.6, 1.25, { name: `eq-${layer}`, alt: "min over G max over D of V(D,G) = E over x from p_data of log D(x) + E over z from p_z of log(1 − D(G(z)))" }));
    return [
      { fx: [fade(eq[0])] },
      { fx: [fade(eq[1]), pulse(eq[1])] },
      { fx: [fade([eq[2], eq[3]]), pulse(eq[3])] },
      { fx: [fade(s.cast)] },
      { fx: [fade(s.board)] },
      { fx: [fade(s.r1)] },
      { fx: [fade(s.r2)] },
      { fx: [fade(s.r3), pulse(s.r3)] },
      { fx: [fade(s.r4)] },
      { fx: [fade(s.r5)] },
    ];
  },
  notes: NOTES[3],
};
// Slide 4: the GAN objective, its symbols as a cast, and one worked mini-batch on a scoreboard.
