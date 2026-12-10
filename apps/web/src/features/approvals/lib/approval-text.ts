import { fillWords } from "@/lib/approvals";
import { formatClock, waitingTime } from "@/lib/format";

import type { Approval, ApprovalSubjectType } from "../schemas/approval-schema";
import type { ApprovalWords } from "./approval-words";

type TimeWords = ApprovalWords["time"];
type TypeWords = ApprovalWords["types"];

export interface Waiting {
  short: string;
  long: string;
  iso: string;
}

const capital = (text: string) =>
  text.charAt(0).toLocaleUpperCase() + text.slice(1);

export function typeOne(types: TypeWords, type: ApprovalSubjectType): string {
  return types[type].one;
}

export function objectOf(types: TypeWords, item: Approval): string {
  return fillWords(types[item.subject_type].object, { label: item.label });
}

export const capitalObject = (types: TypeWords, item: Approval) =>
  capital(objectOf(types, item));

export function waitingOf(
  time: TimeWords,
  since: string,
  now: number,
): Waiting {
  const { unit, count, iso } = waitingTime(since, now);
  const long = time[`${unit}Long`];
  return {
    short: fillWords(time[unit], { count }),
    long: fillWords(count === 1 ? long.one : long.other, { count }),
    iso,
  };
}

export function itemLabel(types: TypeWords, item: Approval): string {
  return `${typeOne(types, item.subject_type)} · ${item.label}`;
}

export function heldBackText(
  card: ApprovalWords["card"],
  count: number,
): string {
  return fillWords(count === 1 ? card.heldBackOne : card.heldBackOther, {
    count,
  });
}

export function clockOf(at: string, zone: string): string {
  return formatClock(at, zone);
}
// The words of one approval (E7 §4.2, §6): its type and object, "Type · label", how long it has waited, and held-back figures.
