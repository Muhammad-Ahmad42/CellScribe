import { fade, pulse, story, wipe } from "../lib/story.mjs";
import { NOTES } from "./notes.mjs";

export default {
  layout: "STORY",
  build(slide) {
    const s = story(slide, { art: "scene-6", title: "300 laps around the training track", alt: "Data preparation, then a training loop of six stops repeated 300 times", cite: "Settings: CTGAN reference defaults (Xu et al., 2019) · Adam β₁ = 0.5 (Radford et al., 2016) · proposed, not tuned" });
    const stops = [0, 1, 2, 3, 4, 5].map((i) => s[`stop-${i}`]);
    return [
      { fx: [wipe(s.prep, "down")] },
      { fx: stops.map((n, i) => fade(n, i > 0, 300)) },
      { fx: [fade(s.counter), pulse(s.counter)] },
      { fx: [fade(s.finish)] },
    ];
  },
  notes: NOTES[5],
};
// Slide 6: the dataset preparation and the training loop as laps around a track.
