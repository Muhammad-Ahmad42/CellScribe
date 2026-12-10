import { useId } from "react";

import { Card } from "@/components/ui/card";
import type { Capability } from "@/config/capabilities";
import { hrefFor } from "@/lib/navigation";
import type { NavId } from "@/config/navigation";

import type { OverviewWords } from "../lib/overview-words";
import { PageRow } from "./page-row";

type AgentPagesCardProps = { workspaceId: string; words: OverviewWords };

type Entry = {
  id: NavId;
  key: keyof Omit<OverviewWords["pages"], "title">;
  capability: Capability;
};

const PAGES: readonly Entry[] = [
  { id: "emailAgent.jobs", key: "jobs", capability: "jobs.read" },
  { id: "emailAgent.replies", key: "replies", capability: "replies.read" },
  {
    id: "emailAgent.quarantine",
    key: "quarantine",
    capability: "quarantine.read",
  },
  {
    id: "emailAgent.complaints",
    key: "complaints",
    capability: "complaints.read",
  },
];

export function AgentPagesCard({ workspaceId, words }: AgentPagesCardProps) {
  const headingId = useId();
  const { pages } = words;
  return (
    <Card asChild padding="screen" className="flex flex-col gap-card-tight">
      <section aria-labelledby={headingId}>
        <h2 id={headingId} className="text-card-heading">
          {pages.title}
        </h2>
        <dl className="flex flex-col">
          {PAGES.map(({ id, key, capability }) => (
            <PageRow
              key={id}
              href={hrefFor(id, { workspaceId })}
              capability={capability}
              name={pages[key].name}
              line={pages[key].line}
            />
          ))}
        </dl>
      </section>
    </Card>
  );
}
// F1's "Email agent pages" card (F1 §4): one row per page not already reached from the header, each hidden without the page's capability.
