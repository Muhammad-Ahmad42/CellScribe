import { circleXGlyph, clockGlyph, type Glyph } from "@/components/ui/icons";

import type { QueueJob } from "../schemas/job-schema";

export interface JobLook {
  tone: "neutral" | "outline" | "critical";
  icon: Glyph;
}

const LOOKS: Readonly<Record<QueueJob["state"], JobLook>> = {
  running: { tone: "neutral", icon: clockGlyph },
  waiting: { tone: "outline", icon: clockGlyph },
  failed: { tone: "critical", icon: circleXGlyph },
};

export const jobLook = (state: QueueJob["state"]): JobLook => LOOKS[state];
// A job state's pill (F4 §8): running neutral with a clock, waiting outlined with a clock, failed critical with a crossed circle.
