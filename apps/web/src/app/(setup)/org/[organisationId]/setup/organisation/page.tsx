import { getTranslations } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { routeMetadata } from "@/components/layout/route-stub";
import { navEntry } from "@/config/navigation";
import {
  commonWords,
  OrganisationDetails,
  organisationWords,
  SetupScope,
} from "@/features/workspaces";

export function generateMetadata() {
  return routeMetadata("onboarding.organisation");
}

type OrganisationPageProps = {
  params: Promise<{ organisationId: string }>;
  searchParams: Promise<{ from?: string }>;
};

export default async function OnboardingOrganisationPage({
  params,
  searchParams,
}: OrganisationPageProps) {
  const { organisationId } = await params;
  const { from } = await searchParams;
  const setup = await getTranslations("setup");
  const shell = await getTranslations("shell");
  const read = (key: string) => setup.raw(key);
  return (
    <SetupScope organisationId={organisationId}>
      <OrganisationDetails
        organisationId={organisationId}
        page={shell(navEntry("onboarding.organisation").title)}
        words={organisationWords(read)}
        common={commonWords(read)}
        access={await readAccessWords()}
        fromSettings={from === "settings"}
      />
    </SetupScope>
  );
}
// The Organisation details route (B2): its words, its scope and its form; ?from=settings drops the step line (P50).
