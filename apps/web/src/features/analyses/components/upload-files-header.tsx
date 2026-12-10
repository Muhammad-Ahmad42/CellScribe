"use client";

import Link from "next/link";

import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { PageHeader } from "@/components/layout/page-header";
import { hrefFor } from "@/lib/navigation";

import type { UploadWords } from "../lib/upload-words";
import { UploadBackLink } from "./upload-back-link";

type UploadFilesHeaderProps = {
  workspaceId: string;
  from: "setup" | "new-analysis" | null;
  words: UploadWords;
};

export function UploadFilesHeader({
  workspaceId,
  from,
  words,
}: UploadFilesHeaderProps) {
  const list = hrefFor("analyses.list", { workspaceId });
  const crumbs = from ? (
    <UploadBackLink
      workspaceId={workspaceId}
      from={from}
      labels={{ setup: words.backSetup, start: words.backStart }}
    />
  ) : (
    <Breadcrumbs
      label={words.crumbs}
      items={[{ label: words.listCrumb, href: list }, { label: words.title }]}
      link={Link}
    />
  );
  return (
    <PageHeader crumbs={crumbs} title={words.title} description={words.line} />
  );
}
// E3's header (E3 §4): the crumbs, or the way back to where it was opened from, then the title and its line.
