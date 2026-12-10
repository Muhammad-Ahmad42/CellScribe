"use client";

import { type ComponentProps, createElement } from "react";

import { createChunk, useChunk } from "@/lib/chunks";
import type { SessionScope } from "@/lib/session";

import type { AccessDenied } from "./access-denied";
import { AccessSkeleton } from "./access-skeleton";
import { type AccessWords, causeLine, referenceLine } from "./access-words";
import { ErrorState } from "./error-state";
import type { PageNotFound } from "./page-not-found";

const denied = createChunk<ComponentProps<typeof AccessDenied>>(
  async () => (await import("./access-denied")).AccessDenied,
);

const missing = createChunk<ComponentProps<typeof PageNotFound>>(
  async () => (await import("./page-not-found")).PageNotFound,
);

type InPlaceProps = {
  missing: boolean;
  words: AccessWords;
  page?: string;
  scope: SessionScope | null;
  roles?: readonly string[];
  form?: "frame" | "card";
};

export function InPlace(props: InPlaceProps) {
  const { words, page, scope, roles, form } = props;
  const notFound = useChunk(missing, props.missing);
  const denial = useChunk(denied, !props.missing);
  const { error, retry } = props.missing ? notFound : denial;
  if (error) {
    return (
      <ErrorState
        title={words.denied.errorTitle}
        description={causeLine(error, words)}
        traceId={referenceLine(error, words)}
        retryLabel={words.retry}
        onRetry={retry}
      />
    );
  }
  if (props.missing && notFound.view) {
    return createElement(notFound.view, { words, form });
  }
  if (!props.missing && denial.view) {
    return createElement(denial.view, { words, page, scope, roles });
  }
  return <AccessSkeleton label={words.denied.checking} />;
}
// A8 or A9 in a page's place, loaded only then through lib/chunks (B69), with its own error and Retry if that code fails.
