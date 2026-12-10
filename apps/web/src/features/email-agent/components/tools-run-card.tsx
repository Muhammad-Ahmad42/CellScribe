"use client";

import { useId } from "react";

import { Card } from "@/components/ui/card";

import { toolViews } from "../lib/run-tools";
import type { RunWords } from "../lib/run-words";
import type { AgentRun } from "../schemas/agent-run-schema";
import { ToolCard } from "./tool-card";
import { ToolsTable } from "./tools-table";

type ToolsRunCardProps = { run: AgentRun; words: RunWords };

export function ToolsRunCard({ run, words }: ToolsRunCardProps) {
  const headingId = useId();
  const tools = toolViews(run.tool_calls, words.tools);
  return (
    <Card asChild padding="screen" className="flex flex-col gap-3">
      <section aria-labelledby={headingId}>
        <div className="flex flex-col">
          <h2 id={headingId} className="text-card-heading">
            {words.tools.title}
          </h2>
          <span className="text-meta text-text-muted">{words.tools.line}</span>
        </div>
        {tools.length ? (
          <>
            <ToolsTable tools={tools} words={words.tools} />
            <div className="flex flex-col gap-2 tablet:hidden">
              {tools.map((tool) => (
                <ToolCard key={tool.key} tool={tool} words={words.tools} />
              ))}
            </div>
          </>
        ) : (
          <p className="text-secondary text-text-muted">{words.tools.empty}</p>
        )}
      </section>
    </Card>
  );
}
// F3's tools card (F3 §4.1, §10): the tools the run called, in order, as a table, or as cards on a phone.
