import { getMessages, getTranslations } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { RouteGate } from "@/components/layout/route-gate";
import { routeMetadata } from "@/components/layout/route-stub";
import { navEntry } from "@/config/navigation";
import {
  OrganisationWorkspaces,
  organisationWorkspacesWords,
} from "@/features/workspaces";

type WorkspacesRouteProps = { params: Promise<{ organisationId: string }> };

export function generateMetadata() {
  return routeMetadata("organisation.workspaces");
}

export default async function OrganisationWorkspacesPage({
  params,
}: WorkspacesRouteProps) {
  const { organisationId } = await params;
  const [shell, messages, access] = await Promise.all([
    getTranslations("shell"),
    getMessages(),
    readAccessWords(),
  ]);
  const page = shell(navEntry("organisation.workspaces").title);
  return (
    <RouteGate id="organisation.workspaces" page={page} words={access}>
      <OrganisationWorkspaces
        organisationId={organisationId}
        words={organisationWorkspacesWords(messages.settings)}
        access={access}
      />
    </RouteGate>
  );
}
// The Workspaces route (I1): its words read on the server, the organisation's workspaces behind the route guard.
