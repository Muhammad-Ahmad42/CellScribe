import { getMessages } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { RouteGate } from "@/components/layout/route-gate";
import { routeMetadata } from "@/components/layout/route-stub";
import { DeploymentPage, deploymentWords } from "@/features/admin";

export function generateMetadata() {
  return routeMetadata("organisation.deployment");
}

export default async function OrganisationDeploymentPage() {
  const [messages, access] = await Promise.all([
    getMessages(),
    readAccessWords(),
  ]);
  const words = deploymentWords(messages);
  return (
    <RouteGate id="organisation.deployment" page={words.title} words={access}>
      <DeploymentPage words={words} access={access} />
    </RouteGate>
  );
}
// The Deployment and model route (J17): its words read on the server, the page behind the route guard and the self_hosted flag.
