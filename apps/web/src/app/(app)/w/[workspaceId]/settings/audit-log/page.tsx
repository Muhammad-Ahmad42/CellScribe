import { getMessages, getTranslations } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { RouteGate } from "@/components/layout/route-gate";
import { routeMetadata } from "@/components/layout/route-stub";
import { navEntry } from "@/config/navigation";
import { AuditLogPage, auditWords } from "@/features/admin";

type SettingsAuditLogPageProps = {
  params: Promise<{ workspaceId: string }>;
};

export function generateMetadata() {
  return routeMetadata("settings.auditLog");
}

export default async function SettingsAuditLogPage({
  params,
}: SettingsAuditLogPageProps) {
  const { workspaceId } = await params;
  const [shell, messages, access] = await Promise.all([
    getTranslations("shell"),
    getMessages(),
    readAccessWords(),
  ]);
  const page = shell(navEntry("settings.auditLog").title);
  return (
    <RouteGate id="settings.auditLog" page={page} words={access}>
      <AuditLogPage
        workspaceId={workspaceId}
        words={auditWords(messages)}
        access={access}
      />
    </RouteGate>
  );
}
// The Audit log route (J14): its words read on the server, the page behind the route guard, which loads its data inside it.
