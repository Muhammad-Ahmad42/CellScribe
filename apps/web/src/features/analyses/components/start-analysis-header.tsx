"use client";

import Link from "next/link";

import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { PageHeader } from "@/components/layout/page-header";
import { hrefFor } from "@/lib/navigation";

import type { StartPageWords } from "../lib/start-words";

type StartAnalysisHeaderProps = {
  workspaceId: string;
  words: StartPageWords;
};

export function StartAnalysisHeader({
  workspaceId,
  words,
}: StartAnalysisHeaderProps) {
  const list = hrefFor("analyses.list", { workspaceId });
  return (
    <PageHeader
      crumbs={
        <Breadcrumbs
          label={words.crumbs}
          items={[
            { label: words.listCrumb, href: list },
            { label: words.title },
          ]}
          link={Link}
        />
      }
      title={<span id="start-analysis-title">{words.title}</span>}
      description={words.line}
    />
  );
}
// E2's header (E2 §4): "Analyses" › "Start analysis", the title that names the form, and its line.
