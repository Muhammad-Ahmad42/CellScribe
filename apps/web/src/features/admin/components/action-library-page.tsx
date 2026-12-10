"use client";

import { useState } from "react";

import type { AccessWords } from "@/components/feedback/access-words";
import {
  FailedInPlace,
  showsInPlace,
} from "@/components/feedback/failed-in-place";
import { PartError } from "@/components/feedback/part-error";
import { ActionButton } from "@/components/ui/action-button";
import { plusGlyph } from "@/components/ui/icons";

import {
  useActionLibrary,
  useActionLibraryQuery,
} from "../hooks/use-action-library";
import { useActionLibraryEditor } from "../hooks/use-action-library-editor";
import { ADD_ID } from "../lib/action-library-ids";
import type { ActionLibraryWords } from "../lib/action-library-words";
import { ActionLibraryBody } from "./action-library-body";
import { ActionLibraryHeader } from "./action-library-header";
import { ActionLibrarySkeleton } from "./action-library-skeleton";

export type ActionLibraryPageProps = {
  workspaceId: string;
  words: ActionLibraryWords;
  access: AccessWords;
};

export function ActionLibraryPage(props: ActionLibraryPageProps) {
  const { workspaceId, words, access } = props;
  const query = useActionLibraryQuery();
  const { resource, retry, store } = useActionLibrary(
    workspaceId,
    query.retired,
  );
  const editor = useActionLibraryEditor();
  const [conflict, setConflict] = useState(false);
  if (showsInPlace(resource.error)) {
    const { error } = resource;
    return (
      <FailedInPlace {...{ workspaceId, error, access }} page={words.title} />
    );
  }
  const library = resource.data;
  const addReason = library?.withheld.find(
    (each) => each.action === "add",
  )?.reason;
  const add =
    library && library.families.length > 0 ? (
      <ActionButton
        id={ADD_ID}
        kind="primary"
        icon={plusGlyph}
        className="max-tablet:w-full"
        allowed={addReason === undefined}
        reason={addReason}
        onClick={() => editor.open({ mode: "new", cause: "", opener: ADD_ID })}
      >
        {words.add}
      </ActionButton>
    ) : null;
  const header = (
    <ActionLibraryHeader
      {...{ workspaceId, words, add }}
      fromSetup={query.fromSetup}
    />
  );
  if (library) {
    const body = { workspaceId, library, store, words, query, editor };
    return (
      <>
        {header}
        <ActionLibraryBody
          {...body}
          {...{ conflict, setConflict, addReason }}
        />
      </>
    );
  }
  return (
    <>
      {header}
      {resource.status === "error" ? (
        <PartError
          title={words.errorTitle}
          error={resource.error}
          access={access}
          onRetry={retry}
        />
      ) : (
        <ActionLibrarySkeleton label={words.loading} />
      )}
    </>
  );
}
// J13 Action library (J13 §4, §8): the header with "Add an action", then the body, its loading or its error with Retry, or A8 in place.
