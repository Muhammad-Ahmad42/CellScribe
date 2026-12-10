import { getMessages } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { RouteGate } from "@/components/layout/route-gate";
import { routeMetadata } from "@/components/layout/route-stub";
import { InvitationsScreen, invitationWords } from "@/features/admin";

export function generateMetadata() {
  return routeMetadata("setup.invitations");
}

export default async function SetupInvitationsPage() {
  const [messages, access] = await Promise.all([
    getMessages(),
    readAccessWords(),
  ]);
  const words = invitationWords(messages);
  return (
    <RouteGate id="setup.invitations" page={words.page.title} words={access}>
      <InvitationsScreen words={words} access={access} />
    </RouteGate>
  );
}
// The Invite your team route (B6): its words read on the server, the screen behind the route guard, which loads its data inside it.
