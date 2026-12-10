import { PageHeader } from "@/components/layout/page-header";

import type { RolesWords } from "../lib/roles-words";
import { RoleSummaryCard } from "./role-summary-card";
import { RolesSummarySkeleton } from "./roles-summary-skeleton";
import { RolesTableSkeleton } from "./roles-table-skeleton";

export function RolesSkeleton({ words }: { words: RolesWords }) {
  return (
    <>
      <PageHeader title={words.title} description={words.line} />
      <RoleSummaryCard
        words={words}
        lines={null}
        skeleton={<RolesSummarySkeleton />}
      />
      <RolesTableSkeleton words={words} />
    </>
  );
}
// J4 while it loads (J4 §8): the real title and line, then the summary and the table in skeleton.
