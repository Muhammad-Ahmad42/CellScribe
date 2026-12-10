import { getMessages, getTranslations } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { RouteGate } from "@/components/layout/route-gate";
import { routeMetadata } from "@/components/layout/route-stub";
import { navEntry } from "@/config/navigation";
import {
  newReportWordsOf,
  ReportsPage,
  reportListWords,
} from "@/features/reports";

type ReportsListPageProps = { params: Promise<{ workspaceId: string }> };

export function generateMetadata() {
  return routeMetadata("reports.list");
}

export default async function ReportsListPage({
  params,
}: ReportsListPageProps) {
  const { workspaceId } = await params;
  const [shell, messages, access] = await Promise.all([
    getTranslations("shell"),
    getMessages(),
    readAccessWords(),
  ]);
  const page = shell(navEntry("reports.list").title);
  return (
    <RouteGate id="reports.list" page={page} words={access}>
      <ReportsPage
        workspaceId={workspaceId}
        words={reportListWords(messages.reports)}
        newWords={newReportWordsOf(messages.reports)}
        access={access}
      />
    </RouteGate>
  );
}
// The Reports route (G1): its words read on the server, the reports list behind the route guard, which loads its data inside it.
