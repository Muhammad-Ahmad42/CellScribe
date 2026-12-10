import { fillTemplate, formatNumber } from "@/lib/format";

import type { AgentToolCall } from "../schemas/agent-run-schema";
import type { RunWords } from "./run-words";

export interface ToolView {
  key: string;
  name: string;
  access: string;
  input: string;
  result: string;
  time: string;
  state: AgentToolCall["state"];
  stateWord: string;
}

const SECOND = 1000;

export function toolViews(
  calls: readonly AgentToolCall[],
  words: RunWords["tools"],
): ToolView[] {
  return calls.map((call, index) => {
    const seconds =
      call.duration_ms === null ? null : call.duration_ms / SECOND;
    return {
      key: `${call.tool}-${index}`,
      name: words.names[call.tool],
      access: words.access[call.access],
      input: call.input_summary,
      result: call.output_summary ?? words.dash,
      time:
        seconds === null
          ? words.dash
          : fillTemplate(words.seconds, { value: formatNumber(seconds, 1) }),
      state: call.state,
      stateWord: words.states[call.state],
    };
  });
}
// The tools a run called as rows (F3 §8): the tool's word, its access, what it ran on and returned, its time in seconds and its state.
