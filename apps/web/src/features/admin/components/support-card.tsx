import { Card } from "@/components/ui/card";
import { CardHead } from "@/components/ui/card-head";

import type { DeploymentWords } from "../lib/deployment-words";
import type { DeploymentMode } from "../schemas/deployment-schema";
import { DeploymentHealthLink } from "./deployment-health-link";
import { DeploymentLine } from "./deployment-line";

type SupportCardProps = {
  mode: DeploymentMode;
  words: DeploymentWords["support"];
  workspaceId: string | null;
  canOpenHealth: boolean;
};

export function SupportCard(props: SupportCardProps) {
  const { mode, words, workspaceId, canOpenHealth } = props;
  const reason = workspaceId ? words.askAdmin : words.noMembership;
  return (
    <Card asChild padding="side" className="flex flex-col gap-card-tight">
      <aside aria-label={words.title}>
        <CardHead title={words.title} />
        <dl className="flex flex-col">
          <DeploymentLine item={words.errorReports} value={words.kept} />
          <DeploymentLine
            item={words.vendor}
            value={mode === "air_gapped" ? words.bundleOnly : words.off}
          />
        </dl>
        <DeploymentHealthLink
          {...{ workspaceId, reason }}
          allowed={canOpenHealth}
          label={words.link}
        />
      </aside>
    </Card>
  );
}
// J17's Errors and support card (J17 §4): where error reports stay, the vendor support line, and the link to service health.
