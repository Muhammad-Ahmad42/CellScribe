import { getMessages } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { RouteGate } from "@/components/layout/route-gate";
import { routeMetadata } from "@/components/layout/route-stub";
import { SsoPage, ssoWords } from "@/features/admin";
import { ReadVisitProvider } from "@/lib/reads/read-visit";

export function generateMetadata() {
  return routeMetadata("organisation.singleSignOn");
}

export default async function OrganisationSingleSignOnPage() {
  const [messages, access] = await Promise.all([
    getMessages(),
    readAccessWords(),
  ]);
  const words = ssoWords(messages.settings);
  return (
    <RouteGate id="organisation.singleSignOn" page={words.title} words={access}>
      <ReadVisitProvider>
        <SsoPage words={words} access={access} />
      </ReadVisitProvider>
    </RouteGate>
  );
}
// The Single sign-on route (J5): its words read on the server, the page behind the route guard and the flag, which loads its data inside.
