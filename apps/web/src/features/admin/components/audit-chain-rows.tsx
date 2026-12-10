import { RuleRow } from "@/components/ui/rule-row";
import {
  displayName,
  fillTemplate,
  formatClock,
  formatInstantDayWithYear,
} from "@/lib/format";

import type { AuditWords } from "../lib/audit-words";
import type { AuditChain } from "../schemas/audit-schema";

type AuditChainRowsProps = {
  chain: AuditChain;
  words: AuditWords;
  zone: string;
  meId: string | null;
};

const STACK =
  "tabular-nums max-tablet:flex-col max-tablet:gap-1 max-tablet:[&>dd]:text-start";

function nameOf(
  by: { id: string; name: string } | null,
  props: AuditChainRowsProps,
) {
  const copy = props.words.chain;
  if (!by) return copy.nightly;
  return by.id === props.meId ? copy.you : displayName(by.name);
}

function lastCheckOf(props: AuditChainRowsProps) {
  const { chain, words, zone } = props;
  const check = chain.last_check;
  if (!check) return words.chain.notChecked;
  return fillTemplate(words.chain.lastCheckValue, {
    day: formatInstantDayWithYear(check.at, zone),
    time: formatClock(check.at, zone),
    name: nameOf(check.by, props),
    count: check.events_checked,
  });
}

export function AuditChainRows(props: AuditChainRowsProps) {
  const { chain, words } = props;
  const copy = words.chain;
  const years = chain.archived_years;
  const kept = { years: chain.retention_years };
  const days = { days: chain.prompt_retention_days };
  const rows = [
    [copy.lastCheck, lastCheckOf(props)],
    [copy.keptFor, fillTemplate(copy.keptForValue, kept)],
    [copy.promptText, fillTemplate(copy.promptTextValue, days)],
    [copy.archived, years.length ? years.join(", ") : copy.noneArchived],
  ] as const;
  return (
    <dl className="m-0 flex flex-col">
      {rows.map(([item, value]) => (
        <RuleRow
          key={item}
          described
          item={item}
          approver={value}
          className={STACK}
        />
      ))}
    </dl>
  );
}
// The chain card's four rule rows (J14 §8): last check, kept for, prompt and output text, archived years; stacked on a phone.
