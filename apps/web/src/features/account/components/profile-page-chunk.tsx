"use client";

import { createElement } from "react";

import { PartError } from "@/components/feedback/part-error";
import { PageHeader } from "@/components/layout/page-header";
import { createChunk, useChunk } from "@/lib/chunks";

import type { ProfilePageProps } from "./profile-page";
import { ProfileSkeleton } from "./profile-skeleton";

const page = createChunk<ProfilePageProps>(async () => {
  const { ProfilePage: loaded } = await import("./profile-page");
  return loaded;
});

export function ProfilePage(props: ProfilePageProps) {
  const { words, access } = props;
  const { view, error, retry } = useChunk(page);
  if (view) return createElement(view, props);
  return (
    <div className="flex min-w-0 flex-col gap-page-region">
      <PageHeader title={words.title} description={words.line} />
      {error ? (
        <PartError
          title={words.errorTitle}
          error={error}
          access={access}
          onRetry={retry}
        />
      ) : (
        <ProfileSkeleton heading={words.details.heading} />
      )}
    </div>
  );
}
// J1 in its chunk (P147): the header and the Details skeleton meanwhile, its own error with Retry if the code fails to load.
