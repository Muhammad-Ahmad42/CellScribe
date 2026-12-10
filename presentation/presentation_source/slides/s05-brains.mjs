import { fade, story, wipe } from "../lib/story.mjs";
import { NOTES } from "./notes.mjs";

export default {
  layout: "STORY",
  build(slide) {
    const s = story(slide, { art: "scene-5", title: "What's inside each robot's head", alt: "Proposed Generator and Discriminator layers drawn as bricks", cite: "Layer sizes from the CTGAN reference (Xu et al., 2019) · proposed design, not built yet" });
    return [
      { fx: [fade(s.gmind)] },
      { fx: [fade(s.dmind)] },
      { fx: [wipe(s.hand)] },
      { fx: [fade(s.goals)] },
    ];
  },
  notes: NOTES[4],
};
// Slide 5: the proposed architecture, drawn as layer bricks inside each robot's thought cloud.
