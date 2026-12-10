"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import { showsInPlace } from "@/components/feedback/failed-in-place";
import { InPlace } from "@/components/feedback/in-place";
import { PartError } from "@/components/feedback/part-error";
import { PageHeader } from "@/components/layout/page-header";

import { useDeployment } from "../hooks/use-deployment";
import type { DeploymentWords } from "../lib/deployment-words";
import { DeploymentBody } from "./deployment-body";
import { DeploymentSkeleton } from "./deployment-skeleton";

export type DeploymentPageProps = {
  words: DeploymentWords;
  access: AccessWords;
};

export function DeploymentPage({ words, access }: DeploymentPageProps) {
  const view = useDeployment();
  const { organisationId, resource, retry } = view;
  if (showsInPlace(resource.error)) {
    const scope = organisationId ? { organisationId } : null;
    const roles = resource.error.requiredRoles;
    return (
      <InPlace
        missing={false}
        {...{ words: access, page: words.title }}
        {...{ scope, roles }}
      />
    );
  }
  const header = <PageHeader title={words.title} description={words.line} />;
  if (resource.status === "error" && !resource.data) {
    return (
      <>
        {header}
        <PartError
          title={words.errorTitle}
          error={resource.error}
          access={access}
          onRetry={retry}
        />
      </>
    );
  }
  if (!resource.data) return <DeploymentSkeleton words={words} />;
  return (
    <div className="flex flex-col gap-page-region">
      {header}
      <DeploymentBody
        {...{ words, access }}
        deployment={resource.data}
        zone={view.zone}
        workspaceId={view.workspaceId}
        canOpenHealth={view.canOpenHealth}
      />
    </div>
  );
}
// J17 Deployment and model (J17 §4, §8): the header, the stale banner and the three cards, or its loading, error or A8 in place.
