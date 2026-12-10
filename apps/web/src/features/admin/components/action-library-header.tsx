"use client";

import Link from "next/link";
import type { ReactNode } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { chevronLeftGlyph } from "@/components/ui/icons";
import { hrefFor } from "@/lib/navigation";
import { useCan } from "@/lib/session";

import type { ActionLibraryWords } from "../lib/action-library-words";

type HeaderProps = {
  workspaceId: string;
  words: ActionLibraryWords;
  fromSetup: boolean;
  add: ReactNode;
};

export function ActionLibraryHeader(props: HeaderProps) {
  const { workspaceId, words, fromSetup, add } = props;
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
      actions={add}
    />
  );
}
// J13's header (J13 §4): "Back to setup" from the checklist for those who manage settings, the title, its line and "Add an action".
