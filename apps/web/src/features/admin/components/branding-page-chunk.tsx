"use client";

import { createElement } from "react";

import { PartError } from "@/components/feedback/part-error";
import { PageHeader } from "@/components/layout/page-header";
import { createChunk, useChunk } from "@/lib/chunks";

import type { BrandingPageProps } from "./branding-page";
import { BrandingSkeleton } from "./branding-skeleton";

const page = createChunk<BrandingPageProps>(async () => {
  const { BrandingPage: loaded } = await import("./branding-page");
  return loaded;
});

export function BrandingPage(props: BrandingPageProps) {
  const { words, access } = props;
  const { view, error, retry } = useChunk(page);
  if (view) return createElement(view, props);
  return (
    <>
      <PageHeader title={words.title} description={words.line} />
      {error ? (
        <PartError
          title={words.errorTitle}
          error={error}
          access={access}
          onRetry={retry}
        />
      ) : (
        <BrandingSkeleton words={words} />
      )}
    </>
  );
}
// J20 in its chunk (P147): the header and the skeleton meanwhile, its own error with Retry if the code fails to load.
