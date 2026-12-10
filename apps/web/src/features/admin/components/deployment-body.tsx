"use client";

import type { AccessWords } from "@/components/feedback/access-words";

import type { DeploymentWords } from "../lib/deployment-words";
import type { Deployment } from "../schemas/deployment-schema";
import { DeploymentSection } from "./deployment-section";
import { DeploymentStaleBanner } from "./deployment-stale-banner";
import { InstallCard } from "./install-card";
import { SupportCard } from "./support-card";
import { VersionsCard } from "./versions-card";

export type DeploymentBodyProps = {
  deployment: Deployment;
  words: DeploymentWords;
  access: AccessWords;
  zone: string;
  workspaceId: string | null;
  canOpenHealth: boolean;
};

export function DeploymentBody(props: DeploymentBodyProps) {
  const { deployment, words, access, zone, workspaceId, canOpenHealth } = props;
  const title = words.sectionError;
  const stale = deployment.stale && deployment.checked_at !== null;
  return (
    <>
      {stale && deployment.checked_at ? (
        <DeploymentStaleBanner
          checkedAt={deployment.checked_at}
          zone={zone}
          words={words.stale}
        />
      ) : null}
      <div className="flex flex-wrap items-start gap-page-region">
        <div className="flex min-w-0 grow-2 basis-split-main flex-col gap-page-region">
          <DeploymentSection {...{ title, access }}>
            <InstallCard deployment={deployment} words={words} />
          </DeploymentSection>
          <DeploymentSection {...{ title, access }}>
            <VersionsCard deployment={deployment} words={words} zone={zone} />
          </DeploymentSection>
        </div>
        <div className="min-w-0 grow basis-split-side wide:max-w-list-side-wide">
          <DeploymentSection {...{ title, access }}>
            <SupportCard
              mode={deployment.mode}
              words={words.support}
              {...{ workspaceId, canOpenHealth }}
            />
          </DeploymentSection>
        </div>
      </div>
    </>
  );
}
// J17's body (J17 §4): the stale banner, then the install and versions cards beside the support card, each failing alone.
