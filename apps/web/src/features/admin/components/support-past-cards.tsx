import { fillTemplate } from "@/lib/format";

import { type Clock, dayTimeText } from "../lib/service-health-text";
import type { ServiceHealthWords } from "../lib/service-health-words";
import {
  auditHref,
  endedText,
  granteeName,
  lastMoment,
} from "../lib/support-grants-text";
import type { SupportGrant } from "../schemas/support-grants-schema";
import { ServiceHealthLink } from "./service-health-link";

type SupportPastCardsProps = {
  workspaceId: string;
  grants: SupportGrant[];
  clock: Clock;
  meId: string | null;
  words: ServiceHealthWords;
};

export function SupportPastCards(props: SupportPastCardsProps) {
  const { workspaceId, grants, clock, meId, words } = props;
  const { past } = words;
  return (
    <ul aria-label={past.title} className="flex flex-col tablet:hidden">
      {grants.map((grant) => {
        const name = granteeName(grant);
        const range = fillTemplate(past.range, {
          from: dayTimeText(grant.starts_at, clock, past.moment),
          until: dayTimeText(lastMoment(grant), clock, past.moment),
        });
        return (
          <li
            key={grant.id}
            className="flex flex-col gap-1 border-t border-border py-3 first:border-t-0"
          >
            <span className="flex flex-wrap justify-between gap-2">
              <span className="font-semibold">{name}</span>
              <span className="text-secondary text-text-muted">
                {endedText(grant, words, meId)}
              </span>
            </span>
            <span className="text-secondary tabular-nums">{range}</span>
            <span className="text-secondary wrap-anywhere text-text-muted">
              {grant.reason}
            </span>
            <ServiceHealthLink
              href={auditHref(workspaceId, grant, clock)}
              capability="audit.read"
              name={fillTemplate(past.auditName, { name })}
            >
              {past.audit}
            </ServiceHealthLink>
          </li>
        );
      })}
    </ul>
  );
}
// J21's Past access on a phone (J21 §10): a card per grant with the person and how it ended, the span, the reason and the audit log.
