import { getMessages } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { RouteGate } from "@/components/layout/route-gate";
import { routeMetadata } from "@/components/layout/route-stub";
import { RolesPage, rolesWords } from "@/features/admin";

export function generateMetadata() {
  return routeMetadata("organisation.roles");
}

export default async function OrganisationRolesPage() {
  const [messages, access] = await Promise.all([
    getMessages(),
    readAccessWords(),
  ]);
  const words = rolesWords(messages);
  return (
    <RouteGate id="organisation.roles" page={words.title} words={access}>
      <RolesPage words={words} access={access} />
    </RouteGate>
  );
}
// The Roles and permissions route (J4): its words read on the server, the page behind the route guard, which loads its data inside it.
