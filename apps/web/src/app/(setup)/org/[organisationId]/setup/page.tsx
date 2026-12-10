import { getTranslations } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { routeMetadata } from "@/components/layout/route-stub";
import { navEntry } from "@/config/navigation";
import {
  commonWords,
  SetupScope,
  WelcomeCard,
  welcomeWords,
} from "@/features/workspaces";

export function generateMetadata() {
  return routeMetadata("onboarding.welcome");
}

export default async function OnboardingWelcomePage({
  params,
}: {
  params: Promise<{ organisationId: string }>;
}) {
  const { organisationId } = await params;
  const setup = await getTranslations("setup");
  const shell = await getTranslations("shell");
  const read = (key: string) => setup.raw(key);
  return (
    <SetupScope organisationId={organisationId}>
      <WelcomeCard
        organisationId={organisationId}
        page={shell(navEntry("onboarding.welcome").title)}
        words={welcomeWords(read)}
        common={commonWords(read)}
        access={await readAccessWords()}
      />
    </SetupScope>
  );
}
// The Welcome route (B1): its words, its scope and its card, inside the (setup) layout's frame and footer.
