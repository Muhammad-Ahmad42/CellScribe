"use client";

import { ActionButton } from "@/components/ui/action-button";
import { clockGlyph } from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";
import { fillTemplate } from "@/lib/format";

import type { JobResult } from "../hooks/use-support-writes";
import type { Clock } from "../lib/service-health-text";
import type { ServiceHealthWords } from "../lib/service-health-words";
import {
  auditHref,
  grantedLine,
  granteeName,
  untilText,
  withheldReason,
} from "../lib/support-grants-text";
import type {
  GrantDuration,
  SupportGrant,
} from "../schemas/support-grants-schema";
import { ServiceHealthLink } from "./service-health-link";
import { SupportExtendForm } from "./support-extend-form";

type SupportGrantRowProps = {
  workspaceId: string;
  grant: SupportGrant;
  clock: Clock;
  meId: string | null;
  words: ServiceHealthWords;
  busy: boolean;
  extending: boolean;
  onExtendOpen: (open: boolean) => void;
  onExtend: (hours: GrantDuration) => Promise<JobResult>;
  onEnd: () => void;
};

export function SupportGrantRow(props: SupportGrantRowProps) {
  const { workspaceId, grant, clock, meId, words, busy, extending } = props;
  const { support } = words;
  const name = granteeName(grant);
  const can = (action: "extend" | "end") =>
    grant.allowed_actions.includes(action);
  return (
    <li className="flex flex-wrap gap-x-4 gap-y-2 border-t border-border py-3 first:border-t-0">
      <div className="flex min-w-0 grow basis-approval-text flex-col gap-1">
        <span className="flex flex-wrap items-center gap-2">
          <span
            data-grantee={grant.grantee.id}
            tabIndex={-1}
            className="font-semibold outline-none"
          >
            {name}
          </span>
          <span className="text-text-muted">{grant.grantee.team_label}</span>
          <Pill tone="neutral" icon={clockGlyph} size="sm">
            {untilText(grant, clock, words)}
          </Pill>
        </span>
        <span className="text-secondary text-text-muted tabular-nums">
          {grantedLine(grant, clock, words, meId)}
        </span>
        <span className="text-secondary wrap-anywhere">
          {fillTemplate(support.reason, { reason: grant.reason })}
        </span>
      </div>
      {extending ? (
        <SupportExtendForm
          name={name}
          words={words.extend}
          busy={busy}
          onExtend={props.onExtend}
          onCancel={() => props.onExtendOpen(false)}
        />
      ) : (
        <div className="ms-auto flex flex-wrap items-start gap-2 max-tablet:w-full max-tablet:flex-col max-tablet:*:w-full">
          <ActionButton
            size="sm"
            allowed={can("extend")}
            reason={withheldReason(grant, "extend")}
            aria-label={fillTemplate(support.extendName, { name })}
            onClick={() => props.onExtendOpen(true)}
          >
            {support.extend}
          </ActionButton>
          <ActionButton
            size="sm"
            kind="danger-quiet"
            allowed={can("end")}
            reason={withheldReason(grant, "end")}
            loading={busy}
            aria-label={fillTemplate(support.endName, { name })}
            onClick={props.onEnd}
          >
            {support.end}
          </ActionButton>
          <ServiceHealthLink
            href={auditHref(workspaceId, grant, clock)}
            capability="audit.read"
            name={fillTemplate(support.auditName, { name })}
            className="self-start"
          >
            {support.audit}
          </ServiceHealthLink>
        </div>
      )}
    </li>
  );
}
// One active support grant (J21 §4.2): the person, until when, who granted it and the last use, the reason; extend, end, audit log.
