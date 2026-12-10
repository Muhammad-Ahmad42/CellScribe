"use client";

import Link from "next/link";

import { PageHeader } from "@/components/layout/page-header";
import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { pluralTemplate } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";

import type { ChecklistWords } from "../lib/setup-checklist-words";
import type { Setup } from "../schemas/setup-schema";

type SetupHeaderProps = {
  setup: Setup;
  workspaceId: string;
  workspace: string;
  words: ChecklistWords;
};

const WIDE = "max-tablet:w-full";

export function SetupHeader({
  setup,
  workspaceId,
  workspace,
  words,
}: SetupHeaderProps) {
  const { done, total } = setup.progress;
  const finish = setup.required_done ? (
    <Button asChild kind="primary" className={WIDE}>
      <Link href={hrefFor("setup.complete", { workspaceId })}>
        {words.finish}
      </Link>
    </Button>
  ) : (
    <ActionButton
      allowed={false}
      reason={words.finishHeld}
      kind="primary"
      className={WIDE}
    >
      {words.finish}
    </ActionButton>
  );
  return (
    <PageHeader
      title={words.title}
      description={pluralTemplate(words.progress, total, {
        workspace,
        done,
        total,
      })}
      actions={finish}
      className="max-tablet:[&>div:last-child]:w-full"
    />
  );
}
// B5's header (B5 §4, §7): the workspace and how far setup is, and Finish setup, held back until the required steps are done.
