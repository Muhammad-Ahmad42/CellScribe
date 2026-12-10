"use client";

import Link from "next/link";

import { TextLink } from "@/components/ui/text-link";
import { displayName, fillTemplate, formatShortDay } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";
import { useAccess } from "@/lib/session";

import type { AskWords } from "../lib/ask-words";
import type { AnswerCitation } from "../schemas/question";

type AnswerCitationsProps = {
  workspaceId: string;
  citations: readonly AnswerCitation[];
  words: AskWords["answer"];
};

type Opens = { issue: boolean; cell: boolean; document: boolean };

function linkOf(
  citation: AnswerCitation,
  workspaceId: string,
  words: AskWords["answer"],
) {
  if (citation.kind === "issue") {
    const label = fillTemplate(words.citedIssue, {
      cellName: displayName(citation.cell_name),
      kpiName: displayName(citation.kpi_name),
      day: formatShortDay(citation.day),
    });
    return {
      label,
      href: hrefFor("worklist.issue", { workspaceId, issueId: citation.id }),
    };
  }
  if (citation.kind === "cell") {
    const cellId = String(citation.id);
    return {
      label: displayName(citation.name),
      href: hrefFor("network.cell", { workspaceId, cellId }),
    };
  }
  return {
    label: displayName(citation.title),
    href: hrefFor("knowledge.documents", { workspaceId }),
  };
}

export function AnswerCitations({
  workspaceId,
  citations,
  words,
}: AnswerCitationsProps) {
  const opens: Opens = {
    issue: useAccess({ capability: "issues.read" }),
    cell: useAccess({ capability: "cells.read", flag: "web_workspace" }),
    document: useAccess({
      capability: "knowledge.read",
      flag: "knowledge_base",
    }),
  };
  if (citations.length === 0) return null;
  return (
    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-secondary">
      <span className="text-label tracking-label text-text-muted">
        {words.cited}
      </span>
      {citations.map((citation) => {
        const { label, href } = linkOf(citation, workspaceId, words);
        const key = `${citation.kind}-${citation.id}`;
        if (!opens[citation.kind]) return <span key={key}>{label}</span>;
        return (
          <TextLink key={key} asChild>
            <Link href={href}>{label}</Link>
          </TextLink>
        );
      })}
    </div>
  );
}
// The "Cited" row (D11 §4, §7): the issue opens D4, the cell D5, the document D12; plain text where the page is not open to you.
