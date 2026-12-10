import { Card } from "@/components/ui/card";
import { fillTemplate } from "@/lib/format";

import type { ToolView } from "../lib/run-tools";
import type { RunWords } from "../lib/run-words";
import { ToolStatePill } from "./tool-state-pill";

type ToolCardProps = { tool: ToolView; words: RunWords["tools"] };

export function ToolCard({ tool, words }: ToolCardProps) {
  return (
    <Card
      tone="flat"
      nested
      className="flex flex-col gap-stack-tight px-card-compact-inline py-3"
    >
      <span className="flex items-center justify-between gap-2">
        <span className="font-semibold">{tool.name}</span>
        <ToolStatePill state={tool.state} word={tool.stateWord} />
      </span>
      <span className="text-secondary wrap-anywhere">
        {fillTemplate(words.ranOn, { input: tool.input })}
      </span>
      <span className="text-secondary wrap-anywhere tabular-nums">
        {fillTemplate(words.result, { result: tool.result, time: tool.time })}
      </span>
    </Card>
  );
}
// One tool on a phone (F3 §10): the tool with its state pill, "Ran on {input}", then "{result} · {time}".
