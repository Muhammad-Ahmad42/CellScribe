"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import { showsInPlace } from "@/components/feedback/failed-in-place";
import { InPlace } from "@/components/feedback/in-place";
import { PartError } from "@/components/feedback/part-error";
import { PageHeader } from "@/components/layout/page-header";

import { useLicence } from "../hooks/use-licence";
import type { LicenceWords } from "../lib/licence-words";
import { LicenceBody } from "./licence-body";
import { LicenceSkeleton } from "./licence-skeleton";

export type LicencePageProps = { words: LicenceWords; access: AccessWords };

export function LicencePage({ words, access }: LicencePageProps) {
  const view = useLicence();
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
  if (!resource.data) return <LicenceSkeleton words={words} />;
  return (
    <div className="flex flex-col gap-page-region">
      {header}
      <LicenceBody
        {...{ words, organisationId }}
        read={resource.data}
        store={view.store}
        zone={view.zone}
        canSeeUsage={view.canSeeUsage}
      />
    </div>
  );
}
// J19 Licence (J19 §4, §8): the header and body, or its loading, error with Retry, or A8 in place.
