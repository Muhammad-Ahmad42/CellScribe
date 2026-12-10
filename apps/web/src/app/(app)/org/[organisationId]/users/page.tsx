import { getMessages } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { RouteGate } from "@/components/layout/route-gate";
import { routeMetadata } from "@/components/layout/route-stub";
import { UsersPage, usersWords } from "@/features/admin";

export function generateMetadata() {
  return routeMetadata("organisation.users");
}

export default async function OrganisationUsersPage() {
  const [messages, access] = await Promise.all([
    getMessages(),
    readAccessWords(),
  ]);
  const words = usersWords(messages);
  return (
    <RouteGate id="organisation.users" page={words.page.title} words={access}>
      <UsersPage words={words} access={access} />
    </RouteGate>
  );
}
// The Users route (J3): its words read on the server, the screen behind the route guard, which loads its data inside it.
