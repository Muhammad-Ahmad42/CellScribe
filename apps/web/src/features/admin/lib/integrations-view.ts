import {
  circleCheckGlyph,
  clockGlyph,
  type Glyph,
  listChecksGlyph,
  messageSquareGlyph,
  triangleAlertGlyph,
} from "@/components/ui/icons";
import {
  fillTemplate,
  formatClock,
  formatInstantDayWithYear,
} from "@/lib/format";

import type {
  Integration,
  IntegrationCategory,
} from "../schemas/integrations-schema";
import type { IntegrationsWords } from "./integrations-words";

type Tone = "success" | "warning" | "neutral";

const LOOKS: Readonly<
  Record<
    Integration["status"],
    {
      tone: Tone;
      icon: Glyph;
      word: "connected" | "needsAttention" | "notTested";
    }
  >
> = {
  connected: { tone: "success", icon: circleCheckGlyph, word: "connected" },
  needs_attention: {
    tone: "warning",
    icon: triangleAlertGlyph,
    word: "needsAttention",
  },
  not_tested: { tone: "neutral", icon: clockGlyph, word: "notTested" },
};

export const statusLook = (status: Integration["status"]) => LOOKS[status];

export const categoryIcon = (category: IntegrationCategory): Glyph =>
  category === "chat" ? messageSquareGlyph : listChecksGlyph;

export function dayTime(value: string, zone: string): string {
  return `${formatInstantDayWithYear(value, zone)} · ${formatClock(value, zone)}`;
}

export function testedLine(
  row: Integration,
  zone: string,
  words: IntegrationsWords["row"],
): string {
  if (!row.last_tested_at) return words.neverTested;
  const time = dayTime(row.last_tested_at, zone);
  return fillTemplate(words.tested, { time });
}
// J15's connection row look (J15 §6.1): the status Pill's tone, icon and word, the category's tile icon and the last test line.
