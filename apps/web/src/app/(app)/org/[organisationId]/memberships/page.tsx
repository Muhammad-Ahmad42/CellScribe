import { getMessages } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { RouteGate } from "@/components/layout/route-gate";
import { routeMetadata } from "@/components/layout/route-stub";
import { WorkspaceAccess, workspaceAccessWords } from "@/features/workspaces";

type OrganisationMembershipsPageProps = {
  params: Promise<{ organisationId: string }>;
};

export function generateMetadata() {
  return routeMetadata("organisation.memberships");
}

export default async function OrganisationMembershipsPage({
  params,
}: OrganisationMembershipsPageProps) {
  const { organisationId } = await params;
  const [messages, access] = await Promise.all([
    getMessages(),
    readAccessWords(),
  ]);
  const words = workspaceAccessWords(messages);
  return (
    <RouteGate
      id="organisation.memberships"
      page={words.page.title}
      words={access}
    >
      <WorkspaceAccess
        organisationId={organisationId}
        words={words}
        access={access}
      />
    </RouteGate>
  );
}
// The Workspace access route (I2): its words read on the server, the page behind the route guard, which loads its data inside it.
