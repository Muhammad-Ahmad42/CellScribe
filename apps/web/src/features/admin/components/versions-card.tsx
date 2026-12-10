import { Card } from "@/components/ui/card";
import { CardHead } from "@/components/ui/card-head";
import { formatInstantDayWithYear } from "@/lib/format";

import { checkedLine, versionRows } from "../lib/deployment-view";
import type { DeploymentWords } from "../lib/deployment-words";
import type { Deployment } from "../schemas/deployment-schema";
import { VersionsCards } from "./versions-cards";
import { VersionsTable } from "./versions-table";

type VersionsCardProps = {
  deployment: Deployment;
  words: DeploymentWords;
  zone: string;
};

export function VersionsCard({ deployment, words, zone }: VersionsCardProps) {
  const text = words.versions;
  const airGapped = deployment.mode === "air_gapped";
  const rows = versionRows(deployment, (instant) =>
    formatInstantDayWithYear(instant, zone),
  );
  const upToDate = !airGapped && deployment.updates.length === 0;
  return (
    <Card asChild padding="screen" className="flex flex-col gap-card-tight">
      <section aria-label={text.title}>
        <CardHead title={text.title} />
        <VersionsTable rows={rows} words={text} />
        <VersionsCards rows={rows} words={text} />
        {upToDate ? <p className="text-secondary">{text.upToDate}</p> : null}
        <p className="text-secondary text-text-muted">
          {airGapped ? text.bundleAirGapped : text.bundle}
        </p>
        <p className="text-secondary text-text-muted tabular-nums">
          {checkedLine(text, deployment, zone)}
        </p>
      </section>
    </Card>
  );
}
// J17's Versions card (J17 §4): the table or cards, the up-to-date line, the bundle paragraph and the update-check line.
