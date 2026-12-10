import { fade, story } from "../lib/story.mjs";
import { NOTES } from "./notes.mjs";

export default {
  layout: "STORY",
  build(slide) {
    const s = story(slide, { art: "scene-9", title: "Four exams before a fake row is trusted", alt: "Fidelity, utility, detectability and privacy tests, each not run yet, and two reported facts", cite: "TSTR: Esteban et al., 2017 · C2ST: Lopez-Paz and Oquab, 2017 · distance to closest record: Park et al., 2018 · facts: Product plan" });
    return [
      { fx: [fade(s.e1)] },
      { fx: [fade(s.e2)] },
      { fx: [fade(s.e3)] },
      { fx: [fade(s.e4)] },
      { fx: [fade(s.evidence)] },
    ];
  },
  notes: NOTES[8],
};
// Slide 9: the evaluation plan as four exams, honestly stamped not run yet, and the evidence the sources report.
