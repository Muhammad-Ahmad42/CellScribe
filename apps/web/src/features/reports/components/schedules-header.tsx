"use client";

import Link from "next/link";

import { PageHeader } from "@/components/layout/page-header";
import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { chevronLeftGlyph } from "@/components/ui/icons";
import { hrefFor } from "@/lib/navigation";
import { useCan } from "@/lib/session";

import type { SchedulesWords } from "../lib/schedules-words";

type SchedulesHeaderProps = {
  workspaceId: string;
  words: SchedulesWords;
  fromSetup: boolean;
  create: {
    label: string;
    allowed: boolean;
    reason: string | undefined;
    onCreate: () => void;
  };
};

export function SchedulesHeader(props: SchedulesHeaderProps) {
  const { workspaceId, words, fromSetup, create } = props;
  const canSetup = useCan("settings.manage");
  const crumbs =
    fromSetup && canSetup ? (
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
      description={words.line}
      crumbs={crumbs}
      actions={
        <ActionButton
          kind="primary"
          allowed={create.allowed}
          reason={create.reason}
          onClick={create.onCreate}
        >
          {create.label}
        </ActionButton>
      }
    />
  );
}
// J12's page header (J12 §4): "Back to setup" when opened from the checklist, the title and its line, and the open tab's create.
