import {
  circleCheckGlyph,
  circleXGlyph,
  clockGlyph,
} from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";

import type { AgentToolCall } from "../schemas/agent-run-schema";

type ToolStatePillProps = { state: AgentToolCall["state"]; word: string };

export function ToolStatePill({ state, word }: ToolStatePillProps) {
  if (state === "done") {
    return (
      <Pill size="sm" tone="success" icon={circleCheckGlyph}>
        {word}
      </Pill>
    );
  }
  if (state === "failed") {
    return (
      <Pill size="sm" tone="critical" icon={circleXGlyph}>
        {word}
      </Pill>
    );
  }
  if (state === "running") {
    return (
      <Pill size="sm" tone="neutral" icon={clockGlyph}>
        {word}
      </Pill>
    );
  }
  return (
    <Pill size="sm" tone="outline">
      {word}
    </Pill>
  );
}
// The state of one tool call as a small pill with an icon and a word (F3 §4.1).
