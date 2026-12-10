import type { Capability } from "@/config/capabilities";
import {
  fillTemplate,
  formatClock,
  formatLongDate,
  pluralTemplate,
} from "@/lib/format";
import { hrefFor } from "@/lib/navigation";

import type { EmailSummary } from "../schemas/email-summary-schema";
import type { EmailType } from "../schemas/emails-schema";
import type { OverviewWords } from "./overview-words";

export type OutcomeKey = "sent" | "waiting" | "quarantined" | "failed";

export type OutcomeView = {
  key: OutcomeKey;
  label: string;
  count: number;
  meta: string;
  link: string;
  linkName: string;
  figureName: string;
  href: string;
  capability: Capability;
};

export type TypeView = {
  type: EmailType;
  name: string;
  count: number;
  rule: string;
  href: string | null;
  linkName: string | null;
};

export type OverviewScope = { workspaceId: string; day: string; zone: string };

const emailsHref = (scope: OverviewScope, search: Record<string, string>) =>
  hrefFor("emailAgent.emails", { workspaceId: scope.workspaceId }, search);

export function lineOf(
  words: OverviewWords,
  now: number,
  zone: string,
  total: number | null,
) {
  const date = formatLongDate(now, zone);
  if (total === null) return { date, count: "" };
  const count =
    total === 0 ? words.count.none : pluralTemplate(words.count, total);
  return { date, count };
}

export function lineText(
  words: OverviewWords,
  line: { date: string; count: string },
) {
  return line.count ? fillTemplate(words.line, line) : line.date;
}

function waitingMeta(
  summary: EmailSummary,
  words: OverviewWords,
  zone: string,
) {
  const since = summary.oldest_waiting_since;
  if (summary.outcomes.waiting === 0 || !since) {
    return words.outcomes.waiting.none;
  }
  const time = formatClock(since, zone);
  return fillTemplate(words.outcomes.waiting.meta, { time });
}

function metaOf(
  key: OutcomeKey,
  summary: EmailSummary,
  words: OverviewWords,
  zone: string,
) {
  if (key === "sent") return words.outcomes.sent.meta;
  if (key === "waiting") return waitingMeta(summary, words, zone);
  const count = summary.outcomes[key];
  const group = words.outcomes[key];
  if (count === 0) return group.none;
  return count === 1 ? group.one : group.other;
}

type Target = [OutcomeKey, number, string, Capability];

function targetsOf(summary: EmailSummary, scope: OverviewScope): Target[] {
  const { workspaceId, day } = scope;
  const { outcomes } = summary;
  const params = { workspaceId };
  const replies = hrefFor("emailAgent.replies", params, {
    release: "on_its_own",
    day,
  });
  return [
    ["sent", outcomes.sent_on_its_own, replies, "replies.read"],
    [
      "waiting",
      outcomes.waiting,
      emailsHref(scope, { state: "waiting", day }),
      "threads.read",
    ],
    [
      "quarantined",
      outcomes.quarantined,
      hrefFor("emailAgent.quarantine", params),
      "quarantine.read",
    ],
    [
      "failed",
      outcomes.failed,
      emailsHref(scope, { state: "failed", day }),
      "threads.read",
    ],
  ];
}

export function outcomesOf(
  summary: EmailSummary,
  words: OverviewWords,
  scope: OverviewScope,
): OutcomeView[] {
  return targetsOf(summary, scope).map(([key, count, href, capability]) => {
    const { label, link } = words.outcomes[key];
    return {
      key,
      label,
      count,
      meta: metaOf(key, summary, words, scope.zone),
      link,
      linkName: fillTemplate(words.outcomes.linkName, { link, count }),
      figureName: fillTemplate(words.outcomes.figureName, { label, count }),
      href,
      capability,
    };
  });
}

export function typesOf(
  summary: EmailSummary,
  words: OverviewWords,
  scope: OverviewScope,
): TypeView[] {
  return summary.by_type.map((row) => {
    const name = words.typeNames[row.email_type];
    const open = row.count > 0;
    const form = row.count === 1 ? words.types.linkOne : words.types.linkOther;
    const search = { type: row.email_type, day: scope.day };
    return {
      type: row.email_type,
      name,
      count: row.count,
      rule: row.rule_label,
      href: open ? emailsHref(scope, search) : null,
      linkName: open
        ? fillTemplate(form, { type: name, count: row.count })
        : null,
    };
  });
}
// F1's figures as the page shows them (F1 §4, §8): the header line, the four outcome cards with their links, and the seven type rows.
