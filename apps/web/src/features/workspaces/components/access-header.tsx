"use client";

import type { RefObject } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { fillTemplate } from "@/lib/format";

import type { WorkspaceAccessWords } from "../lib/workspace-access-words";

const PHONE_ACTIONS = "max-tablet:[&>div:last-child]:w-full";

type AccessHeaderProps = {
  words: WorkspaceAccessWords["page"];
  organisation: string;
  addRef?: RefObject<HTMLButtonElement | null>;
  onAdd?: () => void;
};

export function AccessHeader({
  words,
  organisation,
  addRef,
  onAdd,
}: AccessHeaderProps) {
  const line = organisation ? (
    fillTemplate(words.line, { organisation })
  ) : (
    <Skeleton className="h-3 w-3/5" />
  );
  return (
    <PageHeader
      title={words.title}
      description={line}
      className={PHONE_ACTIONS}
      actions={
        <Button
          ref={addRef}
          kind="primary"
          className="max-tablet:w-full"
          disabled={!onAdd}
          onClick={onAdd}
        >
          {words.add}
        </Button>
      }
    />
  );
}
// I2's plain header (I2 §4): the title, "Who holds which role…" and the primary "Add a person", full width on a phone.
