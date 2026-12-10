import { PageHeader } from "@/components/layout/page-header";
import { Card } from "@/components/ui/card";
import { CardHead } from "@/components/ui/card-head";
import { Skeleton } from "@/components/ui/skeleton";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

import type { WorkspaceSettingsWords } from "../lib/workspace-settings-words";
import { WorkspaceSettingsKpiSkeleton } from "./workspace-settings-kpi-skeleton";

const FIELDS = { details: [1, 2, 3, 4, 5], health: [1, 2] };

function fields(keys: readonly number[]) {
  return keys.map((key) => (
    <span key={key} className="flex flex-col gap-field">
      <Skeleton className="h-3 w-1/4" />
      <Skeleton className="h-control" />
    </span>
  ));
}

export function WorkspaceSettingsSkeleton({
  words,
}: {
  words: WorkspaceSettingsWords;
}) {
  return (
    <div aria-busy="true" className="flex flex-col gap-page-region">
      <PageHeader title={words.title} />
      <VisuallyHidden role="status">{words.loading}</VisuallyHidden>
      <Card padding="screen" className="flex flex-col gap-4">
        <CardHead title={words.details.title} />
        {fields(FIELDS.details)}
      </Card>
      <Card padding="screen" className="flex flex-col gap-4">
        <CardHead title={words.health.title} />
        {fields(FIELDS.health)}
      </Card>
      <Card padding="none" className="overflow-hidden">
        <div className="border-b border-border px-card-inline py-4">
          <h2 className="text-card-heading">{words.kpis.title}</h2>
        </div>
        <WorkspaceSettingsKpiSkeleton />
      </Card>
    </div>
  );
}
// J6 while it loads (J6 §8): the header and both card heads at once, fields as a label over a 40 skeleton, and six table rows.
