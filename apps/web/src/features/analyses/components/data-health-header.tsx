"use client";

import Link from "next/link";
import type { ReactNode } from "react";

import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { PageHeader } from "@/components/layout/page-header";
import { Pill } from "@/components/ui/pill";
import { fillTemplate } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";

import { loadPeriod, metaOf, pillOf } from "../lib/load-health-view";
import type { LoadHealthWords } from "../lib/load-health-words";
import type { LoadHealth } from "../schemas/load-health-schema";
import { UploadBackLink } from "./upload-back-link";

type DataHealthHeaderProps = {
  workspaceId: string;
  load: LoadHealth;
  from: string | null;
  crumbsLabel: string;
  listLabel: string;
  words: LoadHealthWords;
  primary: ReactNode;
};

export function DataHealthHeader(props: DataHealthHeaderProps) {
  const { workspaceId, load, from, words } = props;
  const period = loadPeriod(load);
  const pill = pillOf(load, words);
  const list = hrefFor("analyses.list", { workspaceId });
  const crumbs =
    from === "setup" ? (
      <UploadBackLink
        workspaceId={workspaceId}
        from="setup"
        labels={{ setup: words.backSetup, start: words.backSetup }}
      />
    ) : (
      <Breadcrumbs
        label={props.crumbsLabel}
        items={[
          { label: props.listLabel, href: list },
          { label: fillTemplate(words.crumb, { period }) },
        ]}
        link={Link}
      />
    );
  return (
    <PageHeader
      crumbs={crumbs}
      title={fillTemplate(words.title, { period })}
      marks={
        pill ? (
          <Pill tone={pill.tone} icon={pill.icon}>
            {pill.label}
          </Pill>
        ) : undefined
      }
      description={metaOf(load, words)}
      actions={props.primary}
      className="max-tablet:[&>div:last-child>div:last-child]:w-full"
    />
  );
}
// E4's header (E4 §4): the crumbs or "Back to setup", the title with its pill and meta line, and the primary at the end.
