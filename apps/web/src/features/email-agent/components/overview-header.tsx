"use client";

import Link from "next/link";

import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { hrefFor } from "@/lib/navigation";

import type { OverviewWords } from "../lib/overview-words";
import { OverviewLine } from "./overview-line";

type Line = { date: string; count: string };

type OverviewHeaderProps = {
  workspaceId: string;
  words: OverviewWords;
  line: Line;
  loading: boolean;
};

export function OverviewHeader(props: OverviewHeaderProps) {
  const { workspaceId, words } = props;
  return (
    <PageHeader
      title={words.title}
      description={<OverviewLine {...props} />}
      className="max-tablet:[&>div:last-child]:w-full"
      actions={
        <Button asChild kind="primary" className="max-tablet:w-full">
          <Link href={hrefFor("emailAgent.emails", { workspaceId })}>
            {words.openEmails}
          </Link>
        </Button>
      }
    />
  );
}
// F1's plain page header (F1 §4): the title, the day and its count, and the primary "Open emails"; the count is a skeleton while it loads.
