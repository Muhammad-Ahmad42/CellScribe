import { getMessages, getTranslations } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { RouteGate } from "@/components/layout/route-gate";
import { routeMetadata } from "@/components/layout/route-stub";
import { navEntry } from "@/config/navigation";
import { CompliancePacksPage, complianceWords } from "@/features/reports";
import { readRejectWords } from "@/lib/approvals/read-reject-words";

type ReportsCompliancePacksPageProps = {
  params: Promise<{ workspaceId: string }>;
};

export function generateMetadata() {
  return routeMetadata("reports.compliancePacks");
}

export default async function ReportsCompliancePacksPage({
  params,
}: ReportsCompliancePacksPageProps) {
  const { workspaceId } = await params;
  const [shell, messages, access, reject] = await Promise.all([
    getTranslations("shell"),
    getMessages(),
    readAccessWords(),
    readRejectWords(),
  ]);
  const page = shell(navEntry("reports.compliancePacks").title);
  return (
    <RouteGate id="reports.compliancePacks" page={page} words={access}>
      <CompliancePacksPage
        workspaceId={workspaceId}
        words={complianceWords(messages.reports)}
        access={access}
        reject={reject}
      />
    </RouteGate>
  );
}
// The Compliance packs route (G3): its words and O6's and O7's read on the server, the page behind the route guard.
