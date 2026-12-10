import { getMessages } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { RouteGate } from "@/components/layout/route-gate";
import { routeMetadata } from "@/components/layout/route-stub";
import { LicencePage, licenceWords } from "@/features/admin";

export function generateMetadata() {
  return routeMetadata("organisation.licence");
}

export default async function OrganisationLicencePage() {
  const [messages, access] = await Promise.all([
    getMessages(),
    readAccessWords(),
  ]);
  const words = licenceWords(messages);
  return (
    <RouteGate id="organisation.licence" page={words.title} words={access}>
      <LicencePage words={words} access={access} />
    </RouteGate>
  );
}
// The Licence route (J19): its words read on the server, the page behind the route guard and the plans_and_licence flag.
