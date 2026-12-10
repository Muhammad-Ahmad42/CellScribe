import { fade, story } from "../lib/story.mjs";
import { NOTES } from "./notes.mjs";

export default {
  layout: "STORY",
  build(slide) {
    const s = story(slide, { art: "scene-8", title: "What you can click today", alt: "The designed CellScribe issue screen on a laptop with four sticky notes, and the six-screen flow", cite: "Screens: CellScribe design export, Daylight theme · numbers on screen are design sample data" });
    return [
      { auto: true, fx: [fade(s.laptop)] },
      { fx: [fade(s["note-0"])] },
      { fx: [fade(s["note-1"])] },
      { fx: [fade(s["note-2"])] },
      { fx: [fade(s["note-3"])] },
      { fx: [fade(s.flow), fade(s.status, true)] },
    ];
  },
  notes: NOTES[7],
};
// Slide 8: the working design prototype, annotated, with the designed morning flow.
