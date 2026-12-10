"use client";

import { useState } from "react";

import { EmptyState } from "@/components/feedback/empty-state";
import { HideWithheld } from "@/components/ui/hide-withheld";
import { bookOpenCheckGlyph } from "@/components/ui/icons";
import { VisuallyHidden } from "@/components/ui/visually-hidden";
import { useZoneClock } from "@/lib/reads";
import { useMe } from "@/lib/session";

import type { useActionLibraryQuery } from "../hooks/use-action-library";
import type { useActionLibraryEditor } from "../hooks/use-action-library-editor";
import { EMPTY_ADD_ID } from "../lib/action-library-ids";
import { shownLine } from "../lib/action-library-text";
import { familyCounts, knownFamily } from "../lib/action-library-view";
import type { ActionLibraryWords } from "../lib/action-library-words";
import type {
  ActionLibrary,
  ActionLibraryStore,
} from "../store/action-library-store";
import { ActionLibraryBanners } from "./action-library-banners";
import { ActionLibraryCards } from "./action-library-cards";
import { ActionLibraryEmpty } from "./action-library-empty";
import { ActionLibraryToolbar } from "./action-library-toolbar";

type BodyProps = {
  workspaceId: string;
  library: ActionLibrary;
  store: ActionLibraryStore;
  words: ActionLibraryWords;
  query: ReturnType<typeof useActionLibraryQuery>;
  editor: ReturnType<typeof useActionLibraryEditor>;
  conflict: boolean;
  setConflict: (shown: boolean) => void;
  addReason: string | undefined;
};

export function ActionLibraryBody(props: BodyProps) {
  const { workspaceId, library, words, query, editor, addReason } = props;
  const zone = useZoneClock(workspaceId).zone;
  const meId = useMe()?.user.id ?? null;
  const [said, setSaid] = useState("");
  if (library.families.length === 0) {
    const { title, line } = words.noCauses;
    return (
      <EmptyState icon={bookOpenCheckGlyph} title={title} description={line} />
    );
  }
  const family = knownFamily(library, query.family);
  const counts = familyCounts(library);
  const chooseFamily = (code: string | null) => {
    query.chooseFamily(code);
    const shown = counts.filter((each) => code === null || each.code === code);
    setSaid(
      shownLine(
        shown.reduce((sum, each) => sum + each.count, 0),
        words,
      ),
    );
  };
  const noRetired =
    library.retired && !library.actions.some((each) => each.retired_at);
  const offered = library.actions.some((each) => !each.retired_at);
  return (
    <>
      <ActionLibraryBanners
        viewOnly={addReason !== undefined}
        conflict={props.conflict}
        words={words}
      />
      <ActionLibraryToolbar
        counts={counts}
        family={family}
        retired={query.retired}
        words={words.toolbar}
        onFamily={chooseFamily}
        onRetired={query.showRetired}
      />
      {noRetired ? (
        <p className="text-secondary text-text-muted">
          {words.toolbar.noRetired}
        </p>
      ) : null}
      {offered || editor.editing ? null : (
        <ActionLibraryEmpty
          words={words}
          allowed={addReason === undefined}
          reason={addReason}
          onAdd={() =>
            editor.open({ mode: "new", cause: "", opener: EMPTY_ADD_ID })
          }
        />
      )}
      <HideWithheld when={addReason !== undefined}>
        <ActionLibraryCards
          {...props}
          family={family}
          context={{ words, zone, meId }}
          canAdd={addReason === undefined}
        />
      </HideWithheld>
      <VisuallyHidden role="status">{said || null}</VisuallyHidden>
    </>
  );
}
// J13's body (J13 §4, §8): no causes, or the banners, toolbar, "No retired actions.", the empty state and the cause cards.
