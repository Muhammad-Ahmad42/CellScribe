"use client";

import Link from "next/link";
import type { MouseEvent } from "react";

import { TOUCH_AREA } from "@/components/ui/touch-target";
import { displayName, fillTemplate, pluralTemplate } from "@/lib/format";
import { mergeClasses } from "@/lib/styling/variants";

import { heldLabelId, heldSubjectId } from "../hooks/held-focus";
import { heldTimeText } from "../lib/held-time";
import type { QuarantineWords } from "../lib/quarantine-words";
import type { QuarantineItem } from "../schemas/quarantine-schema";

type HeldCardSubjectProps = {
  item: QuarantineItem;
  words: QuarantineWords;
  zone: string;
  now: number;
  onSelect: (id: string) => void;
};

export function HeldCardSubject(props: HeldCardSubjectProps) {
  const { item, words, zone, now, onSelect } = props;
  const address = displayName(item.from.address);
  const subject = item.subject ? displayName(item.subject) : words.noSubject;
  const time = heldTimeText(item.received_at, zone, now, words.panel).shown;
  const files = item.attachment_count
    ? pluralTemplate(words.card.attachments, item.attachment_count)
    : null;
  const tail = fillTemplate(files ? words.card.tailFiles : words.card.tail, {
    time,
    attachments: files ?? "",
  });
  const choose = (event: MouseEvent) => {
    event.preventDefault();
    onSelect(item.id);
  };
  return (
    <>
      <Link
        id={heldSubjectId(item.id)}
        href={`?email=${item.id}`}
        aria-label={fillTemplate(words.card.linkName, { subject, address })}
        onClick={choose}
        className={mergeClasses(
          TOUCH_AREA,
          "rounded-sm font-semibold text-text no-underline hover:underline focus-visible:focus-ring",
        )}
      >
        <bdi id={heldLabelId(item.id)}>{subject}</bdi>
      </Link>
      <span className="text-meta wrap-anywhere text-text-muted tabular-nums">
        <bdi>{address}</bdi>
        {tail}
      </span>
    </>
  );
}
// A held card's subject link and meta line (F7 §4.1): the masked subject, then address, time and files, each untrusted string in bdi.
