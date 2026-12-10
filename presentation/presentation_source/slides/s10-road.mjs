import { K } from "../lib/theme.mjs";
import { fade, line, story, wipe } from "../lib/story.mjs";
import { NOTES } from "./notes.mjs";

export default {
  layout: "STORY_DARK",
  build(slide) {
    const s = story(slide, { art: "scene-10", title: "The road ahead", dark: true, alt: "A road with milestones, limitations as potholes, and the robots at D(x) = one half", cite: "References and the full limitations list: speaker notes and PRESENTATION_NOTES.md" });
    line(slide, "When D can no longer tell, and CellScribe's checks still pass, the synthetic data is ready to build on.", { x: 0.6, y: 1.2, w: 6.6, h: 1.1, size: 20, bold: true, color: K.mint, name: "closing" });
    return [
      { auto: true, fx: ["m1", "m2", "m3", "m4"].map((m, i) => wipe(s[m], "up", i > 0)) },
      { fx: [fade(s.holes)] },
      { fx: [fade(s.team)] },
      { fx: [fade("closing")] },
    ];
  },
  notes: NOTES[9],
};
// Slide 10: the roadmap, the limitations and the closing message.
