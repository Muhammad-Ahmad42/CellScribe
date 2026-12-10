import Link from "next/link";

import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { PageHeader } from "@/components/layout/page-header";
import { hrefFor } from "@/lib/navigation";

import type { ComplianceWords } from "../lib/compliance-words";

type CompliancePacksHeaderProps = {
  workspaceId: string;
  words: ComplianceWords;
};

export function CompliancePacksHeader({
  workspaceId,
  words,
}: CompliancePacksHeaderProps) {
  const trail = (
    <Breadcrumbs
      label={words.crumbs}
      items={[
        {
          label: words.reports,
          href: hrefFor("reports.list", { workspaceId }),
        },
        { label: words.title },
      ]}
      link={Link}
    />
  );
  return (
    <PageHeader crumbs={trail} title={words.title} description={words.line} />
  );
}
// G3's header (G3 §4): the crumbs Reports and Compliance packs, the title and its line; no action.
