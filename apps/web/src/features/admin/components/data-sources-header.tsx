"use client";

import Link from "next/link";
import { parseAsStringLiteral, useQueryState } from "nuqs";

import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { chevronLeftGlyph } from "@/components/ui/icons";
import { fillTemplate } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";
import { useWorkspace } from "@/lib/session";

import type { DataSourcesWords } from "../lib/data-sources-words";

const fromParser = parseAsStringLiteral(["setup"] as const);

type HeaderProps = { workspaceId: string; words: DataSourcesWords };

export function DataSourcesHeader({ workspaceId, words }: HeaderProps) {
  const [from] = useQueryState("from", fromParser);
  const workspace = useWorkspace(workspaceId)?.name ?? "";
  const crumbs =
    from === "setup" ? (
      <Button asChild kind="tertiary" size="sm" className="-ms-3 self-start">
        <Link href={hrefFor("setup.checklist", { workspaceId })}>
          <Icon glyph={chevronLeftGlyph} />
          {words.backToSetup}
        </Link>
      </Button>
    ) : undefined;
  return (
    <PageHeader
      title={words.title}
      description={fillTemplate(words.line, { workspace })}
      crumbs={crumbs}
    />
  );
}
// J7's page header (J7 §4): "Back to setup" when opened from the checklist, the title, and the workspace's line.
