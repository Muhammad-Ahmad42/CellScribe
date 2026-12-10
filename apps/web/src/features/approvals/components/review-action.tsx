"use client";

import Link from "next/link";

import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { fillWords } from "@/lib/approvals";

import type { ApprovalWords } from "../lib/approval-words";

type ReviewActionProps = {
  words: ApprovalWords["card"];
  object: string;
  href: string | null;
  className: string;
};

export function ReviewAction(props: ReviewActionProps) {
  const { words, object, href, className } = props;
  const name = fillWords(words.reviewName, { object });
  if (!href) {
    return (
      <ActionButton
        allowed={false}
        reason={words.reviewHeld}
        size="sm"
        className={className}
        aria-label={name}
      >
        {words.review}
      </ActionButton>
    );
  }
  return (
    <Button asChild size="sm" className={className}>
      <Link href={href} aria-label={name}>
        {words.review}
      </Link>
    </Button>
  );
}
// A card's Review (E7 §7): a link to the item's page, or disabled with its reason when the person's role cannot open that page.
