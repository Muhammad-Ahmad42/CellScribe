"use client";

import Link from "next/link";

import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { fillTemplate } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";
import { useCan } from "@/lib/session";

import type { RunWords } from "../lib/run-words";

type AttachmentHealthLinkProps = {
  loadId: string;
  score: number;
  name: string;
  words: RunWords["message"];
  workspaceId: string;
};

export function AttachmentHealthLink(props: AttachmentHealthLinkProps) {
  const { loadId, score, name, words, workspaceId } = props;
  const canHealth = useCan("loads.read");
  const label = fillTemplate(words.health, { score });
  if (!canHealth) {
    return (
      <ActionButton
        allowed={false}
        reason={words.noHealth}
        kind="tertiary"
        size="sm"
      >
        {label}
      </ActionButton>
    );
  }
  const href = hrefFor("analyses.dataHealth", { workspaceId, loadId });
  return (
    <Button asChild kind="tertiary" size="sm">
      <Link
        href={href}
        aria-label={fillTemplate(words.healthName, { score, name })}
      >
        {label}
      </Link>
    </Button>
  );
}
// An attachment's "Data health 94 of 100" link to E4 (F3 §7), disabled with its reason when the person can't open loads.
