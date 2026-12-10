"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import {
  FailedInPlace,
  showsInPlace,
} from "@/components/feedback/failed-in-place";
import { PartError } from "@/components/feedback/part-error";
import { PageHeader } from "@/components/layout/page-header";

import { useSsoSettings } from "../hooks/use-sso-settings";
import type { SsoWords } from "../lib/sso-words";
import { SsoForm } from "./sso-form";
import { SsoSkeleton } from "./sso-skeleton";

export type SsoPageProps = { words: SsoWords; access: AccessWords };

export function SsoPage({ words, access }: SsoPageProps) {
  const { resource, retry, store, organisationId, zone } = useSsoSettings();
  if (showsInPlace(resource.error)) {
    const { error } = resource;
    return (
      <FailedInPlace
        workspaceId={null}
        page={words.title}
        error={error}
        access={access}
      />
    );
  }
  const settings = resource.data;
  if (settings) {
    return (
      <SsoForm {...{ settings, store, organisationId, zone, words, access }} />
    );
  }
  if (resource.status !== "error") return <SsoSkeleton words={words} />;
  return (
    <div className="flex flex-col gap-page-region">
      <PageHeader title={words.title} description={words.line} />
      <PartError
        title={words.errorTitle}
        error={resource.error}
        access={access}
        onRetry={retry}
      />
    </div>
  );
}
// J5 Single sign-on (J5 §4, §8): the form, its skeleton, its error with Retry, or A8 in place on a 403.
