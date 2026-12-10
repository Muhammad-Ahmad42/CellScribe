import { fade, story, wipe } from "../lib/story.mjs";
import { NOTES } from "./notes.mjs";

export default {
  layout: "STORY",
  build(slide) {
    const s = story(slide, { art: "scene-2", title: "The data CellScribe needs is locked away", alt: "Locked operator data, a worried engineer and the research question" });
    return [
      { auto: true, fx: [fade(s.vault), fade(s.person, true)] },
      { fx: [fade(s.question)] },
      { fx: [wipe(s.criteria)] },
      { fx: [fade(s.data)] },
    ];
  },
  notes: NOTES[1],
};
// Slide 2: the problem, the audience, the research question and the dataset, told as one scene.
