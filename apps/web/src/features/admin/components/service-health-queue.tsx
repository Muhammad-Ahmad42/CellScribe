import { RuleRow } from "@/components/ui/rule-row";
import { fillTemplate, formatCount } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";

import { type Clock, minutesSince } from "../lib/service-health-text";
import type { ServiceHealthWords } from "../lib/service-health-words";
import type { HealthQueue } from "../schemas/service-health-schema";
import { ServiceHealthLink } from "./service-health-link";

type ServiceHealthQueueProps = {
  workspaceId: string;
  queue: HealthQueue;
  clock: Clock;
  words: ServiceHealthWords;
};

export function ServiceHealthQueue(props: ServiceHealthQueueProps) {
  const { workspaceId, queue, clock, words } = props;
  const rows = words.queue;
  const oldest = queue.oldest_waiting_at;
  const waiting = oldest
    ? fillTemplate(rows.oldest, {
        count: queue.waiting,
        minutes: minutesSince(oldest, clock),
      })
    : formatCount(queue.waiting);
  return (
    <>
      <dl className="flex flex-col tabular-nums">
        <RuleRow
          described
          item={rows.running}
          approver={formatCount(queue.running)}
        />
        <RuleRow described item={rows.waiting} approver={waiting} />
        <RuleRow
          described
          item={rows.failed}
          approver={formatCount(queue.failed)}
        />
      </dl>
      <ServiceHealthLink
        href={hrefFor("emailAgent.jobs", { workspaceId })}
        capability="jobs.read"
        className="-ms-3 mt-auto self-start"
      >
        {rows.link}
      </ServiceHealthLink>
    </>
  );
}
// J21's Processing queue card body (J21 §4.1): running, waiting with the oldest wait, and failed, as tabular figures.
