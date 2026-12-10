import { getTranslations } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { routeMetadata } from "@/components/layout/route-stub";
import {
  ChooseWorkspace,
  chooseWords,
  commonWords,
} from "@/features/workspaces";

export function generateMetadata() {
  return routeMetadata("onboarding.chooseWorkspace");
}

export default async function OnboardingChooseWorkspacePage() {
  const setup = await getTranslations("setup");
  const read = (key: string) => setup.raw(key);
  return (
    <ChooseWorkspace
      words={chooseWords(read)}
      common={commonWords(read)}
      access={await readAccessWords()}
    />
  );
}
// The Choose workspace route (B4): its words and its list of memberships, inside the (setup) layout's frame and footer.
