"use client";

import { createElement } from "react";

import { PartError } from "@/components/feedback/part-error";
import { createChunk, useChunk } from "@/lib/chunks";

import type { RolesPageProps } from "./roles-page";
import { RolesSkeleton } from "./roles-skeleton";

const page = createChunk<RolesPageProps>(async () => {
  const { RolesPage: loaded } = await import("./roles-page");
  return loaded;
});

export function RolesPage(props: RolesPageProps) {
  const { words, access } = props;
  const { view, error, retry } = useChunk(page);
  if (error) {
    const title = words.errorTitle;
    return <PartError {...{ title, error, access }} onRetry={retry} />;
  }
  if (!view) return <RolesSkeleton words={words} />;
  return createElement(view, props);
}
// J4's page in its own chunk (P147): its skeleton meanwhile, and its own error with Retry if the code fails to come.
