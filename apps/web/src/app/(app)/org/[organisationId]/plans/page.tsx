import { getMessages } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { RouteGate } from "@/components/layout/route-gate";
import { routeMetadata } from "@/components/layout/route-stub";
import { PlansPage, plansWords } from "@/features/admin";

export function generateMetadata() {
  return routeMetadata("organisation.plans");
}

export default async function OrganisationPlansPage() {
  const [messages, access] = await Promise.all([
    getMessages(),
    readAccessWords(),
  ]);
  const words = plansWords(messages);
  return (
    <RouteGate id="organisation.plans" page={words.title} words={access}>
      <PlansPage words={words} access={access} />
    </RouteGate>
  );
}
// The Plans and usage route (J18): its words read on the server, the page behind the route guard and the plans_and_licence flag.
