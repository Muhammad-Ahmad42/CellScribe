import { fillTemplate } from "@/lib/format";

import { dayOf } from "../lib/licence-view";
import type { LicenceWords } from "../lib/licence-words";
import type { Licence } from "../schemas/licence-schema";
import { DeploymentLine } from "./deployment-line";
import { LicenceDate } from "./licence-date";
import { LicenceLimit } from "./licence-limit";
import { LicenceStatePill } from "./licence-state-pill";

type LicenceRowsProps = { licence: Licence; words: LicenceWords; zone: string };

export function LicenceRows({ licence, words, zone }: LicenceRowsProps) {
  const { card } = words;
  const note = fillTemplate(words.zoneNote, { zone });
  const { read_only_from: readOnlyFrom } = licence;
  const readOnly = readOnlyFrom
    ? fillTemplate(card.readOnlyFrom, { date: dayOf(readOnlyFrom, zone) })
    : null;
  const limit = (value: number | null, template: string) => (
    <LicenceLimit
      {...{ value, template }}
      noLimit={card.noLimit}
      mark={card.noLimitMark}
    />
  );
  const expires = (
    <span className="flex flex-col items-end gap-1 max-tablet:items-start">
      <LicenceDate instant={licence.expires_at} {...{ zone, note }} />
      {readOnly ? <span className="text-meta">{readOnly}</span> : null}
    </span>
  );
  const state = <LicenceStatePill state={licence.state} words={words.states} />;
  return (
    <dl className="flex flex-col">
      <DeploymentLine item={card.licensedTo} value={licence.licensed_to} />
      <DeploymentLine item={card.status} value={state} />
      <DeploymentLine item={card.expires} value={expires} />
      <DeploymentLine
        item={card.cellLimit}
        value={limit(licence.limits.cells, card.cells)}
      />
      <DeploymentLine
        item={card.workspaceLimit}
        value={limit(licence.limits.workspaces, card.workspaces)}
      />
      <DeploymentLine
        item={card.grace}
        value={fillTemplate(card.days, { count: licence.grace_days })}
      />
      <DeploymentLine
        item={card.keyId}
        value={<code className="font-mono">{licence.key_id}</code>}
      />
    </dl>
  );
}
// J19's rule rows of the licence in force (J19 §4, §6): holder, state, expiry with its read-only date, limits, grace days and key ID.
