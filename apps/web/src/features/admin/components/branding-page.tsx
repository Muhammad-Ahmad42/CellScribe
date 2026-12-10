"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import {
  FailedInPlace,
  showsInPlace,
} from "@/components/feedback/failed-in-place";
import { PartError } from "@/components/feedback/part-error";
import { PageHeader } from "@/components/layout/page-header";

import { useBranding } from "../hooks/use-branding";
import type { BrandingWords } from "../lib/branding-words";
import { BrandingEditor } from "./branding-editor";
import { BrandingSkeleton } from "./branding-skeleton";

export type BrandingPageProps = {
  workspaceId: string;
  words: BrandingWords;
  access: AccessWords;
};

export function BrandingPage({
  workspaceId,
  words,
  access,
}: BrandingPageProps) {
  const { resource, retry, store } = useBranding(workspaceId);
  if (showsInPlace(resource.error)) {
    const { error } = resource;
    return (
      <FailedInPlace {...{ workspaceId, error, access }} page={words.title} />
    );
  }
  const header = <PageHeader title={words.title} description={words.line} />;
  const branding = resource.data;
  return (
    <>
      {header}
      {branding ? (
        <BrandingEditor {...{ workspaceId, branding, store, words }} />
      ) : resource.status === "error" ? (
        <PartError
          title={words.errorTitle}
          error={resource.error}
          access={access}
          onRetry={retry}
        />
      ) : (
        <BrandingSkeleton words={words} />
      )}
    </>
  );
}
// J20 Branding (J20 §4, §8): the header, then the editor, its loading or its error with Retry, or A8 in place on a 403.
