"use client";

import { createElement } from "react";

import { PartError } from "@/components/feedback/part-error";
import { createChunk, useChunk } from "@/lib/chunks";

import type { UsersPageProps } from "./users-page";
import { UsersHeader } from "./users-header";
import { UsersSkeleton } from "./users-skeleton";

const screen = createChunk<UsersPageProps>(async () => {
  const { UsersPage: loaded } = await import("./users-page");
  return loaded;
});

export function UsersPage(props: UsersPageProps) {
  const { words, access } = props;
  const { view, error, retry } = useChunk(screen);
  if (error) {
    const title = words.page.errorTitle;
    return <PartError {...{ title, error, access }} onRetry={retry} />;
  }
  if (!view) {
    return (
      <>
        <UsersHeader words={words.page} organisation="" />
        <UsersSkeleton label={words.page.loading} />
      </>
    );
  }
  return createElement(view, props);
}
// J3 in its own chunk (P147): the header and skeleton rows meanwhile, and its own error with Retry if the code fails to come.
