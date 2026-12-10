import { getTranslations } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { routeMetadata } from "@/components/layout/route-stub";
import { navEntry } from "@/config/navigation";
import {
  commonWords,
  CreateWorkspace,
  SetupScope,
  workspaceFormWords,
} from "@/features/workspaces";

export function generateMetadata() {
  return routeMetadata("onboarding.createWorkspace");
}

type WorkspacePageProps = {
  params: Promise<{ organisationId: string }>;
  searchParams: Promise<{ from?: string }>;
};

export default async function OnboardingCreateWorkspacePage({
  params,
  searchParams,
}: WorkspacePageProps) {
  const { organisationId } = await params;
  const { from } = await searchParams;
  const setup = await getTranslations("setup");
  const shell = await getTranslations("shell");
  const read = (key: string) => setup.raw(key);
  return (
    <SetupScope organisationId={organisationId}>
      <CreateWorkspace
        organisationId={organisationId}
        page={shell(navEntry("onboarding.createWorkspace").title)}
        words={workspaceFormWords(read)}
        common={commonWords(read)}
        access={await readAccessWords()}
        fromWorkspaces={from === "workspaces"}
      />
    </SetupScope>
  );
}
// The Create workspace route (B3): its words, its scope and its form; ?from=workspaces drops the step line and Cancel opens I1.
